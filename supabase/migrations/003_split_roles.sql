alter table staff_key add role text not null default 'owner' check(role in('owner','cashier'));
insert into staff_key(role) values('cashier');
create policy owner_reads_staff_link on staff_key for select using(my_role()='owner' and role='cashier');
create or replace function my_role() returns text language sql stable security definer set search_path=public as $$
  select coalesce((select role from staff where user_id=auth.uid()),
    (select role from staff_key where key::text=current_setting('request.headers',true)::json->>'x-staff-key')) $$;
do $$ begin execute replace(pg_get_functiondef('report(date)'::regprocedure),$s$not in('owner','cashier')$s$,$s$<>'owner'$s$); end $$;
