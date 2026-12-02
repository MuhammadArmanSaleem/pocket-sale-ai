-- Stable, human-readable query numbers. Existing rows are numbered by creation
-- order; new rows continue the same sequence. The number is immutable and unique.
alter table public.support_tickets add column ticket_number bigint;

update public.support_tickets ticket
set ticket_number = numbered.position
from (
  select id, row_number() over (order by created_at, id) as position
  from public.support_tickets
) numbered
where ticket.id = numbered.id;

create sequence public.support_tickets_ticket_number_seq owned by public.support_tickets.ticket_number;

select setval(
  'public.support_tickets_ticket_number_seq',
  coalesce((select max(ticket_number) from public.support_tickets), 0) + 1,
  false
);

alter table public.support_tickets
  alter column ticket_number set default nextval('public.support_tickets_ticket_number_seq'),
  alter column ticket_number set not null;

alter table public.support_tickets
  add constraint support_tickets_ticket_number_key unique (ticket_number);

-- Direct owner inserts omit the number, so the default needs sequence access.
grant usage, select on sequence public.support_tickets_ticket_number_seq to authenticated, service_role;
