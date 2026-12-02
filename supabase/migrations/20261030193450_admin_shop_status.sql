-- Admin shop lifecycle. RLS still keeps admin out of catalogue and order data.
-- Security definer is required because authenticated has no update grant on shops.
create function public.set_shop_active(target_shop uuid, active boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;
  update public.shops set is_active = active where id = target_shop;
  if not found then
    raise exception 'Shop not found';
  end if;
  return true;
end $$;
revoke all on function public.set_shop_active(uuid, boolean) from public, anon;
grant execute on function public.set_shop_active(uuid, boolean) to authenticated;
