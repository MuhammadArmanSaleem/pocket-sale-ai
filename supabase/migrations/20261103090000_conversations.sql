-- Customer conversations arrive through the service-role ingestion contract.
-- Owners read their own shop's threads and append seller replies only.
create table public.conversations (
 id uuid primary key default gen_random_uuid(),
 shop_id uuid not null references public.shops(id) on delete restrict,
 customer_name text not null default '' check(length(customer_name) <= 200),
 customer_phone text not null check(length(btrim(customer_phone)) between 1 and 40),
 channel text not null default 'whatsapp' check(channel = 'whatsapp'),
 status text not null default 'open' check(status in ('open','closed')),
 handling text not null default 'ai' check(handling in ('ai','seller')),
 intent text not null default 'other' check(intent in ('product','delivery','order','other')),
 last_message_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(shop_id,id), unique(shop_id,customer_phone)
);
create table public.conversation_messages (
 id uuid primary key default gen_random_uuid(),
 shop_id uuid not null, conversation_id uuid not null,
 sender text not null check(sender in ('customer','ai','seller','system')),
 body text not null check(length(btrim(body)) between 1 and 4000),
 author_user_id uuid default auth.uid() references public.profiles(user_id) on delete restrict,
 external_message_id text,
 created_at timestamptz not null default now(),
 foreign key(shop_id,conversation_id) references public.conversations(shop_id,id) on delete cascade,
 unique(shop_id,external_message_id),
 check((sender = 'seller' and author_user_id is not null) or (sender <> 'seller' and author_user_id is null))
);
alter table public.conversations enable row level security;
revoke all on public.conversations from public, anon, authenticated;
grant all on public.conversations to service_role;
alter table public.conversation_messages enable row level security;
revoke all on public.conversation_messages from public, anon, authenticated;
grant all on public.conversation_messages to service_role;
create index conversations_shop_recent on public.conversations(shop_id,last_message_at desc);
create index conversation_messages_parent on public.conversation_messages(shop_id,conversation_id,created_at);
create index conversation_messages_activity on public.conversation_messages(shop_id,created_at);
create index conversation_messages_author on public.conversation_messages(author_user_id);

grant select on public.conversations, public.conversation_messages to authenticated;
grant update(handling,status) on public.conversations to authenticated;
grant insert(shop_id,conversation_id,sender,body) on public.conversation_messages to authenticated;
create policy conversations_read on public.conversations for select to authenticated using(private.owns_active_shop(shop_id));
create policy conversations_update on public.conversations for update to authenticated using(private.owns_active_shop(shop_id)) with check(private.owns_active_shop(shop_id));
create policy conversation_messages_read on public.conversation_messages for select to authenticated using(private.owns_active_shop(shop_id));
create policy conversation_messages_insert on public.conversation_messages for insert to authenticated with check(
 private.owns_active_shop(shop_id) and sender='seller' and author_user_id=(select auth.uid())
);

-- Messages are append-only. A seller reply marks the thread as seller-handled
-- and reopens it; customer/ai messages only move the activity timestamp.
create function private.conversation_message_received() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.sender='seller' and ((select auth.uid()) is null or new.author_user_id is distinct from (select auth.uid())) then
  raise exception 'Invalid seller author';
 end if;
 update public.conversations
  set last_message_at=new.created_at,
      handling=case when new.sender='seller' then 'seller' else handling end,
      status=case when new.sender='seller' and status='closed' then 'open' else status end
  where id=new.conversation_id and shop_id=new.shop_id;
 if not found then raise exception 'Unknown conversation'; end if;
 return new;
end $$;
revoke all on function private.conversation_message_received() from public, anon, authenticated;
create trigger conversation_message_received after insert on public.conversation_messages for each row execute function private.conversation_message_received();
create trigger touch_updated_at before update on public.conversations for each row execute function private.set_updated_at();

-- WhatsApp will call this contract later through the server-only ingestion endpoint.
-- The caller normalizes the phone number; this function is the only write path for
-- customer messages and is executable by the service role alone.
create function public.ingest_conversation_message(
 target_shop uuid,
 incoming_phone text,
 incoming_name text,
 incoming_body text,
 incoming_intent text,
 incoming_external_id text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 target_conversation uuid;
 inserted_message uuid;
 duplicate_message uuid;
begin
 if target_shop is null or not exists(select 1 from public.shops where id=target_shop and is_active) then raise exception 'Unknown shop'; end if;
 if incoming_phone is null or length(btrim(incoming_phone)) not between 1 and 40 then raise exception 'Invalid phone'; end if;
 if incoming_body is null or length(btrim(incoming_body)) not between 1 and 4000 then raise exception 'Invalid message'; end if;
 if incoming_intent is null or incoming_intent not in ('product','delivery','order','other') then raise exception 'Invalid intent'; end if;
 if incoming_name is not null and length(incoming_name) > 200 then raise exception 'Invalid customer name'; end if;
 if incoming_external_id is not null and length(btrim(incoming_external_id)) not between 1 and 200 then raise exception 'Invalid external id'; end if;
 if incoming_external_id is not null then
  select id,conversation_id into duplicate_message,target_conversation from public.conversation_messages
   where shop_id=target_shop and external_message_id=incoming_external_id;
  if duplicate_message is not null then
   return jsonb_build_object('conversationId',target_conversation,'messageId',duplicate_message,'duplicate',true);
  end if;
 end if;
 insert into public.conversations(shop_id,customer_name,customer_phone,intent,status,handling)
  values(target_shop,coalesce(btrim(incoming_name),''),btrim(incoming_phone),incoming_intent,'open','ai')
  on conflict (shop_id,customer_phone) do update
   set customer_name=case when btrim(excluded.customer_name)<>'' then excluded.customer_name else public.conversations.customer_name end,
       intent=excluded.intent, status='open', updated_at=now()
  returning id into target_conversation;
 insert into public.conversation_messages(shop_id,conversation_id,sender,body,external_message_id,author_user_id)
  values(target_shop,target_conversation,'customer',btrim(incoming_body),incoming_external_id,null)
  on conflict (shop_id,external_message_id) do nothing
  returning id into inserted_message;
 if inserted_message is null then
  select id into duplicate_message from public.conversation_messages
   where shop_id=target_shop and external_message_id=incoming_external_id;
  return jsonb_build_object('conversationId',target_conversation,'messageId',duplicate_message,'duplicate',true);
 end if;
 return jsonb_build_object('conversationId',target_conversation,'messageId',inserted_message,'duplicate',false);
end $$;
revoke all on function public.ingest_conversation_message(uuid,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.ingest_conversation_message(uuid,text,text,text,text,text) to service_role;

-- Returns the seven-day message series the overview chart reads. RLS still applies
-- and the explicit ownership check keeps the aggregate scoped to an active shop.
create function public.owner_conversation_activity(target_shop uuid)
returns table(day text, message_count integer) language sql stable security invoker set search_path='' as $$
 select to_char((m.created_at at time zone 'UTC')::date,'YYYY-MM-DD') as day, count(*)::int as message_count
 from public.conversation_messages m
 where m.shop_id=target_shop
   and private.owns_active_shop(target_shop)
   and m.created_at >= now() - interval '7 days'
 group by 1 order by 1;
$$;
revoke all on function public.owner_conversation_activity(uuid) from public, anon;
grant execute on function public.owner_conversation_activity(uuid) to authenticated;
