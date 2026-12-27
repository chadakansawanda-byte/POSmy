-- already applied to project yzcqvqqjubwnecadspge as migration pos_v2 (includes mock data)
alter table menu_items add options jsonb not null default '[]', add image text, add emoji text default '🍽️';
alter table shop_tables add opened_at timestamptz, add called_at timestamptz;
alter table orders add takeaway boolean not null default false;
create table shop(id int primary key default 1 check(id=1), name text not null, promptpay text);
create table closings(day date primary key, cash numeric not null, promptpay numeric not null, transfer numeric not null, bills int not null, closed_at timestamptz default now());
alter table shop enable row level security; alter table closings enable row level security;
create policy r on shop for select using(true);
create policy w on shop for all using(my_role()='owner') with check(my_role()='owner');
create policy r on closings for select using(my_role() in('owner','cashier'));
drop function place_order(uuid,uuid,jsonb);
create function place_order(t uuid,k uuid,items jsonb,away boolean default false) returns bigint language plpgsql security definer set search_path=public as $$
declare tid int; oid bigint; x jsonb; m menu_items; extra numeric; names text; n int;
begin
  select id into tid from shop_tables where token=t and active;
  if tid is null then raise exception 'QR ใช้ไม่ได้'; end if;
  if jsonb_array_length(items) not between 1 and 50 then raise exception 'รายการไม่ถูกต้อง'; end if;
  insert into orders(table_id,key,takeaway) values(tid,k,away) on conflict(key) do nothing returning id into oid;
  if oid is null then select id into oid from orders where key=k and table_id=tid; return oid; end if;
  for x in select * from jsonb_array_elements(items) loop
    select * into m from menu_items where id=(x->>'id')::int and available;
    if m.id is null then raise exception 'มีเมนูที่หมดแล้ว'; end if;
    select coalesce(sum((o->>'p')::numeric),0), string_agg(o->>'n',', '), count(*) into extra,names,n from jsonb_array_elements(m.options) o where coalesce(x->'opts','[]') ? (o->>'n');
    if n<>jsonb_array_length(coalesce(x->'opts','[]')) then raise exception 'ตัวเลือกเปลี่ยนแล้ว กรุณาโหลดใหม่'; end if;
    insert into order_items(order_id,item_id,name,price,qty,note) values(oid,m.id,m.name||coalesce(' ('||names||')',''),m.price+extra,(x->>'qty')::int,x->>'note');
  end loop;
  update orders set total=(select sum(price*qty) from order_items where order_id=oid) where id=oid;
  update shop_tables set opened_at=coalesce(opened_at,now()) where id=tid;
  return oid;
end $$;
create function call_staff(t uuid) returns void language sql security definer set search_path=public as $$ update shop_tables set called_at=now() where token=t and active $$;
create function table_action(tid int,a text,dest int default null) returns void language plpgsql security definer set search_path=public as $$
begin
  if my_role() is null then raise exception 'ไม่มีสิทธิ์'; end if;
  if a='open' then update shop_tables set opened_at=now() where id=tid;
  elsif a='ack' then update shop_tables set called_at=null where id=tid;
  elsif a='move' then
    perform 1 from shop_tables where id=dest and opened_at is null and active for update;
    if not found then raise exception 'โต๊ะปลายทางไม่ว่าง'; end if;
    update orders o set table_id=dest where table_id=tid and status<>'cancelled' and not exists(select 1 from payments where order_id=o.id);
    update shop_tables set opened_at=(select opened_at from shop_tables where id=tid) where id=dest;
    update shop_tables set opened_at=null,called_at=null where id=tid;
  elsif a='close' then
    if exists(select 1 from orders o where table_id=tid and status<>'cancelled' and not exists(select 1 from payments where order_id=o.id)) then raise exception 'ยังมีบิลค้างชำระ'; end if;
    update shop_tables set opened_at=null,called_at=null where id=tid;
  end if;
end $$;
create function pay_table(tid int,m text,ids bigint[]) returns void language plpgsql security definer set search_path=public as $$
declare i bigint;
begin
  foreach i in array ids loop
    if not exists(select 1 from orders where id=i and table_id=tid) then raise exception 'ออเดอร์ย้ายโต๊ะแล้ว'; end if;
    perform pay(i,m);
  end loop;
  update shop_tables s set opened_at=null,called_at=null where id=tid and not exists(select 1 from orders o where table_id=s.id and status<>'cancelled' and not exists(select 1 from payments where order_id=o.id));
end $$;
create function report(mon date) returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if coalesce(my_role(),'') not in('owner','cashier') then raise exception 'ไม่มีสิทธิ์'; end if;
  return (with p as (select *,(paid_at at time zone 'Asia/Bangkok')::date d from payments), q as (select * from p where date_trunc('month',d)=date_trunc('month',mon))
  select jsonb_build_object(
    'days',(select coalesce(jsonb_agg(z order by z.day),'[]') from (select d as day,count(*) bills,sum(amount) total,coalesce(sum(amount) filter(where method='cash'),0) cash,coalesce(sum(amount) filter(where method='promptpay'),0) promptpay,coalesce(sum(amount) filter(where method='transfer'),0) transfer from q group by d) z),
    'items',(select coalesce(jsonb_agg(z order by z.total desc),'[]') from (select i.name,sum(i.qty) qty,sum(i.qty*i.price) total from q join order_items i using(order_id) group by 1) z)));
end $$;
create function close_day() returns void language plpgsql security definer set search_path=public as $$
declare t date := (now() at time zone 'Asia/Bangkok')::date;
begin
  if coalesce(my_role(),'') not in('owner','cashier') then raise exception 'ไม่มีสิทธิ์'; end if;
  insert into closings select t,coalesce(sum(amount) filter(where method='cash'),0),coalesce(sum(amount) filter(where method='promptpay'),0),coalesce(sum(amount) filter(where method='transfer'),0),count(*) from payments where (paid_at at time zone 'Asia/Bangkok')::date=t
  on conflict(day) do update set cash=excluded.cash,promptpay=excluded.promptpay,transfer=excluded.transfer,bills=excluded.bills,closed_at=now();
end $$;
-- mock data was applied with the migration; remove it with:
-- delete from payments where order_id in(select id from orders where key::text like '00000000-%');
-- delete from order_items where order_id in(select id from orders where key::text like '00000000-%');
-- delete from orders where key::text like '00000000-%';
