-- Draft orders become confirmable orders. Creation snapshots catalogue prices
-- and totals; confirmation locks the draft and deducts stock in one transaction.
-- There is no reservation: a draft never moves stock until it is confirmed.
create sequence public.order_number_seq as bigint start with 1001;
grant usage on sequence public.order_number_seq to service_role;

alter table public.order_drafts
 add column order_number bigint not null default nextval('public.order_number_seq'),
 add column status text not null default 'draft' check (status in ('draft','confirmed','cancelled')),
 add column conversation_id uuid,
 add column subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
 add column delivery_charge numeric(12,2) not null default 0 check (delivery_charge >= 0),
 add column total numeric(12,2) not null default 0 check (total >= 0),
 add column confirmed_at timestamptz,
 add column cancelled_at timestamptz,
 add constraint order_drafts_number_key unique (order_number),
 add constraint order_drafts_totals_check check (total = subtotal + delivery_charge),
 add constraint order_drafts_state_check check (
  (status = 'draft' and confirmed_at is null and cancelled_at is null)
  or (status = 'confirmed' and confirmed_at is not null and cancelled_at is null)
  or (status = 'cancelled' and cancelled_at is not null and confirmed_at is null)
 ),
 add constraint order_drafts_conversation_fk foreign key (shop_id, conversation_id)
  references public.conversations(shop_id, id) on delete restrict;

alter sequence public.order_number_seq owned by public.order_drafts.order_number;

alter table public.order_draft_items
 add constraint order_draft_items_variant_key unique (draft_id, variant_id);

create index order_drafts_shop_status on public.order_drafts(shop_id, status, created_at desc);
create index order_drafts_conversation on public.order_drafts(shop_id, conversation_id);

-- Order numbers, snapshots and totals are written only by the functions below.
-- Owners keep read access through the existing owner_read policies.
revoke insert, update, delete on public.order_drafts, public.order_draft_items from authenticated;
drop policy owner_insert on public.order_drafts;
drop policy owner_update on public.order_drafts;
drop policy owner_delete on public.order_drafts;
drop policy owner_insert on public.order_draft_items;
drop policy owner_update on public.order_draft_items;
drop policy owner_delete on public.order_draft_items;

-- Creates a draft for the authenticated owner's active shop. Prices, names and
-- variants come from the catalogue, never from the caller. Quantities above the
-- current stock are allowed here because confirmation is the stock gate.
create function public.create_order_draft(
 target_shop uuid,
 buyer_name text,
 buyer_phone text,
 delivery_fee numeric,
 conversation uuid,
 items jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 draft_id uuid;
 order_no bigint;
 draft_subtotal numeric(12,2) := 0;
 item jsonb;
 item_variant uuid;
 item_quantity integer;
 seen_variants uuid[] := '{}';
 variant record;
begin
 if (select auth.uid()) is null or not private.owns_active_shop(target_shop) then
  raise exception 'Order access denied' using errcode='42501';
 end if;
 if buyer_name is null or length(btrim(buyer_name)) not between 1 and 200 then raise exception 'Invalid customer name'; end if;
 if buyer_phone is null or length(btrim(buyer_phone)) not between 1 and 40 then raise exception 'Invalid customer phone'; end if;
 if delivery_fee is null or delivery_fee < 0 or delivery_fee > 999999 then raise exception 'Invalid delivery charge'; end if;
 if conversation is not null and not exists(
  select 1 from public.conversations where id=conversation and shop_id=target_shop
 ) then raise exception 'Unknown conversation'; end if;
 if items is null or jsonb_typeof(items) <> 'array' then raise exception 'Invalid items'; end if;
 if jsonb_array_length(items) < 1 or jsonb_array_length(items) > 50 then raise exception 'Invalid item count'; end if;

 for item in select value from jsonb_array_elements(items) loop
  begin
   item_variant := (item->>'variantId')::uuid;
   item_quantity := (item->>'quantity')::int;
  exception when others then
   raise exception 'Invalid item';
  end;
  if item_quantity is null or item_quantity < 1 or item_quantity > 99 then raise exception 'Invalid quantity'; end if;
  if item_variant = any(seen_variants) then raise exception 'Duplicate item'; end if;
  seen_variants := array_append(seen_variants, item_variant);
 end loop;

 insert into public.order_drafts(shop_id, customer_name, customer_phone, conversation_id)
  values(target_shop, btrim(buyer_name), btrim(buyer_phone), conversation)
  returning id, order_number into draft_id, order_no;

 for item in select value from jsonb_array_elements(items) loop
  item_variant := (item->>'variantId')::uuid;
  item_quantity := (item->>'quantity')::int;
  select v.id, v.size, v.colour, v.unit_price, p.name as product_name
   into variant
   from public.product_variants v
   join public.products p on p.id = v.product_id and p.shop_id = v.shop_id
   where v.id = item_variant and v.shop_id = target_shop;
  if not found then raise exception 'Unknown item'; end if;
  insert into public.order_draft_items(
   shop_id, draft_id, variant_id, quantity,
   product_name_snapshot, size_snapshot, colour_snapshot, unit_price_snapshot
  ) values(
   target_shop, draft_id, item_variant, item_quantity,
   variant.product_name, variant.size, variant.colour, variant.unit_price
  );
  draft_subtotal := draft_subtotal + (item_quantity * variant.unit_price);
 end loop;

 update public.order_drafts
  set subtotal = draft_subtotal,
      delivery_charge = delivery_fee,
      total = draft_subtotal + delivery_fee
  where id = draft_id and shop_id = target_shop;

 return jsonb_build_object(
  'orderId', draft_id,
  'orderNumber', order_no,
  'subtotal', draft_subtotal,
  'total', draft_subtotal + delivery_fee
 );
end $$;
revoke all on function public.create_order_draft(uuid,text,text,numeric,uuid,jsonb) from public, anon;
grant execute on function public.create_order_draft(uuid,text,text,numeric,uuid,jsonb) to authenticated;

-- Confirms a draft and deducts stock atomically. Variants are updated in id
-- order to keep concurrent confirmations from deadlocking. Any shortage raises,
-- which rolls back every deduction and leaves the draft unchanged.
create function public.confirm_order_draft(target_shop uuid, target_draft uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 draft record;
 line record;
 remaining integer;
begin
 if (select auth.uid()) is null or not private.owns_active_shop(target_shop) then
  raise exception 'Order access denied' using errcode='42501';
 end if;
 select id, order_number, status into draft
  from public.order_drafts
  where id = target_draft and shop_id = target_shop
  for update;
 if not found then raise exception 'Unknown order'; end if;
 if draft.status <> 'draft' then raise exception 'Order is not a draft'; end if;
 if not exists(
  select 1 from public.order_draft_items where shop_id = target_shop and draft_id = target_draft
 ) then raise exception 'Order has no items'; end if;

 for line in
  select variant_id, quantity from public.order_draft_items
  where shop_id = target_shop and draft_id = target_draft
  order by variant_id
 loop
  remaining := null;
  update public.product_variants
   set stock_quantity = stock_quantity - line.quantity
   where id = line.variant_id and shop_id = target_shop and stock_quantity >= line.quantity
   returning stock_quantity into remaining;
  if remaining is null then
   raise exception 'insufficient_stock' using errcode='P0001';
  end if;
 end loop;

 update public.order_drafts
  set status = 'confirmed', confirmed_at = now()
  where id = target_draft and shop_id = target_shop;

 return jsonb_build_object('orderId', target_draft, 'orderNumber', draft.order_number, 'status', 'confirmed');
end $$;
revoke all on function public.confirm_order_draft(uuid,uuid) from public, anon;
grant execute on function public.confirm_order_draft(uuid,uuid) to authenticated;

-- Only drafts can be cancelled, because confirmation is the point where stock
-- moves. Cancelling or restocking a confirmed order is a separate future rule.
create function public.cancel_order_draft(target_shop uuid, target_draft uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 draft record;
begin
 if (select auth.uid()) is null or not private.owns_active_shop(target_shop) then
  raise exception 'Order access denied' using errcode='42501';
 end if;
 select id, order_number, status into draft
  from public.order_drafts
  where id = target_draft and shop_id = target_shop
  for update;
 if not found then raise exception 'Unknown order'; end if;
 if draft.status <> 'draft' then raise exception 'Only draft orders can be cancelled'; end if;
 update public.order_drafts
  set status = 'cancelled', cancelled_at = now()
  where id = target_draft and shop_id = target_shop;
 return jsonb_build_object('orderId', target_draft, 'orderNumber', draft.order_number, 'status', 'cancelled');
end $$;
revoke all on function public.cancel_order_draft(uuid,uuid) from public, anon;
grant execute on function public.cancel_order_draft(uuid,uuid) to authenticated;
