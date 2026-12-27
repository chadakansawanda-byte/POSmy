create table staff(user_id uuid primary key references auth.users, name text not null, role text not null check(role in('owner','cashier','kitchen')));
create table shop_tables(id serial primary key, label text not null unique, token uuid not null unique default gen_random_uuid(), active boolean not null default true);
create table menu_items(id serial primary key, category text not null, name text not null, price numeric(12,2) not null check(price>=0), available boolean not null default true);
create table orders(id bigint generated always as identity primary key, table_id int not null references shop_tables, key uuid not null unique, status text not null default 'pending' check(status in('pending','accepted','preparing','ready','served','cancelled')), total numeric(12,2) not null default 0, cancel_reason text, changed_by uuid, created_at timestamptz not null default now());
create table order_items(id bigint generated always as identity primary key, order_id bigint not null references orders, item_id int not null references menu_items, name text not null, price numeric(12,2) not null, qty int not null check(qty between 1 and 50), note text check(length(note)<=200));
create table payments(order_id bigint primary key references orders, method text not null check(method in('cash','promptpay','transfer')), amount numeric(12,2) not null, received_by uuid not null references staff, paid_at timestamptz not null default now());
create index on orders(created_at);
create index on order_items(order_id);

create function my_role() returns text language sql stable security definer set search_path=public as $$ select role from staff where user_id=auth.uid() $$;

alter table staff enable row level security;
alter table shop_tables enable row level security;
alter table menu_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
create policy r on staff for select to authenticated using(user_id=auth.uid() or my_role()='owner');
create policy r on shop_tables for select to authenticated using(my_role() is not null);
create policy w on shop_tables for all to authenticated using(my_role()='owner') with check(my_role()='owner');
create policy r on menu_items for select to anon,authenticated using(true);
create policy w on menu_items for all to authenticated using(my_role()='owner') with check(my_role()='owner');
create policy r on orders for select to authenticated using(my_role() is not null);
create policy r on order_items for select to authenticated using(my_role() is not null);
create policy r on payments for select to authenticated using(my_role() in('owner','cashier'));

create function table_label(t uuid) returns text language sql stable security definer set search_path=public as $$ select label from shop_tables where token=t and active $$;

create function place_order(t uuid, k uuid, items jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare tid int; oid bigint; n int;
begin
  select id into tid from shop_tables where token=t and active;
  if tid is null then raise exception 'QR ใช้ไม่ได้'; end if;
  if jsonb_array_length(items) not between 1 and 50 then raise exception 'รายการไม่ถูกต้อง'; end if;
  insert into orders(table_id,key) values(tid,k) on conflict(key) do nothing returning id into oid;
  if oid is null then select id into oid from orders where key=k and table_id=tid; return oid; end if;
  insert into order_items(order_id,item_id,name,price,qty,note)
    select oid,m.id,m.name,m.price,(x->>'qty')::int,x->>'note' from jsonb_array_elements(items) x join menu_items m on m.id=(x->>'id')::int and m.available;
  get diagnostics n = row_count;
  if n<>jsonb_array_length(items) then raise exception 'มีเมนูที่หมดแล้ว'; end if;
  update orders set total=(select sum(price*qty) from order_items where order_id=oid) where id=oid;
  return oid;
end $$;

create function my_orders(keys uuid[]) returns table(id bigint,status text,total numeric,created_at timestamptz) language sql stable security definer set search_path=public as $$ select id,status,total,created_at from orders where key=any(keys) order by id desc $$;

create function set_status(oid bigint, s text, reason text default null) returns void language plpgsql security definer set search_path=public as $$
begin
  if my_role() is null then raise exception 'ไม่มีสิทธิ์'; end if;
  if s='cancelled' and (my_role()='kitchen' or coalesce(trim(reason),'')='') then raise exception 'ยกเลิกไม่ได้ ตรวจสิทธิ์และเหตุผล'; end if;
  perform 1 from orders where id=oid for update;
  update orders set status=s, cancel_reason=reason, changed_by=auth.uid() where id=oid and not (s='cancelled' and exists(select 1 from payments where order_id=oid))
    and (status,s) in (('pending','accepted'),('accepted','preparing'),('preparing','ready'),('ready','served'),('pending','cancelled'),('accepted','cancelled'));
  if not found then raise exception 'สถานะเปลี่ยนไปแล้ว'; end if;
end $$;

create function pay(oid bigint, m text) returns void language plpgsql security definer set search_path=public as $$
declare a numeric;
begin
  if coalesce(my_role(),'') not in('owner','cashier') then raise exception 'ไม่มีสิทธิ์'; end if;
  select total into a from orders where id=oid and status<>'cancelled' for update;
  if a is null then raise exception 'ไม่พบออเดอร์'; end if;
  insert into payments(order_id,method,amount,received_by) values(oid,m,a,auth.uid());
end $$;

revoke execute on function set_status(bigint,text,text), pay(bigint,text) from public, anon;
grant execute on function set_status(bigint,text,text), pay(bigint,text) to authenticated;
alter publication supabase_realtime add table orders;

insert into shop_tables(label) values('โต๊ะ 1'),('โต๊ะ 2'),('โต๊ะ 3'),('โต๊ะ 4'),('กลับบ้าน');

-- staff link instead of login: open /?s=<key from staff_key>
create table staff_key(key uuid primary key default gen_random_uuid());
alter table staff_key enable row level security;
insert into staff_key default values;
create or replace function my_role() returns text language sql stable security definer set search_path=public as $$
  select coalesce((select role from staff where user_id=auth.uid()),
    (select 'owner' from staff_key where key::text=current_setting('request.headers',true)::json->>'x-staff-key')) $$;
alter policy r on shop_tables to public;
alter policy w on shop_tables to public;
alter policy w on menu_items to public;
alter policy r on orders to public;
alter policy r on order_items to public;
alter policy r on payments to public;
alter table payments alter column received_by drop not null;
grant execute on function set_status(bigint,text,text), pay(bigint,text) to anon;
