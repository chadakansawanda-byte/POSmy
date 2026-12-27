-- replace the two CHANGE_ME values before running; never commit real passwords
create extension if not exists pgcrypto with schema extensions;
alter table staff_key add pw text;
update staff_key set key=gen_random_uuid(), pw=extensions.crypt(case role when 'owner' then 'CHANGE_ME_OWNER' else 'CHANGE_ME_STAFF' end, extensions.gen_salt('bf'));
drop policy owner_reads_staff_link on staff_key;
create table gate(code text primary key);
alter table gate enable row level security;
insert into gate values(encode(extensions.gen_random_bytes(8),'hex'));
create function gate_ok(g text) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from gate where code=g) $$;
create function login(g text,p text) returns uuid language plpgsql security definer set search_path=public,extensions as $$
declare k uuid;
begin
  if gate_ok(g) then select key into k from staff_key where pw=crypt(p,pw); end if;
  if k is null then perform pg_sleep(1); end if;
  return k;
end $$;
