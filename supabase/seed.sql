-- Optional mock data. Order keys start with 00000000- so unseed.sql can remove them.
insert into shop(name) values('ครัวบ้านเรา');
insert into shop_tables(label) values('โต๊ะ 5'),('โต๊ะ 6'),('โต๊ะ 7'),('โต๊ะ 8');
insert into menu_items(category,name,price,emoji,options)
select c,n,p,e,case when c in('จานเดียว','เส้น') then '[{"n":"พิเศษ","p":10},{"n":"ไข่ดาว","p":10},{"n":"ไม่เผ็ด","p":0}]'::jsonb when c='เครื่องดื่ม' then '[{"n":"หวานน้อย","p":0},{"n":"แก้วใหญ่","p":10}]' else '[]' end
from (values('จานเดียว','ข้าวกะเพราหมูสับ',60,'🍛'),('จานเดียว','ข้าวผัดกุ้ง',80,'🍤'),('จานเดียว','ข้าวมันไก่',55,'🍗'),('เส้น','ผัดไทยกุ้งสด',80,'🍜'),('เส้น','ข้าวซอยไก่',70,'🍲'),('กับข้าว','ต้มยำกุ้ง',150,'🦐'),('กับข้าว','ส้มตำไทย',60,'🥗'),('กับข้าว','หมูสะเต๊ะ',90,'🍢'),('เครื่องดื่ม','ชาไทยเย็น',40,'🧋'),('เครื่องดื่ม','น้ำส้มคั้น',45,'🍊'),('ของหวาน','ข้าวเหนียวมะม่วง',90,'🥭'),('ของหวาน','ไอศกรีมกะทิ',35,'🍨')) v(c,n,p,e);
with o as (
  insert into orders(table_id,key,status,created_at)
  select 1+g%4, ('00000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid, case when g<=3 then (array['pending','preparing','ready'])[g] else 'served' end,
    case when g<=3 then now()-g*interval '4 min' when g<=12 then now()-g*interval '6 min' else now()-(g-12)*interval '13 hour' end
  from generate_series(1,90) g returning id)
insert into order_items(order_id,item_id,name,price,qty)
select o.id,m.id,m.name,m.price,1+(o.id+m.id)%2 from o join menu_items m on (o.id*7+m.id)%5=0;
update orders o set total=(select coalesce(sum(price*qty),0) from order_items where order_id=o.id);
insert into payments(order_id,method,amount,paid_at) select id,(array['cash','promptpay'])[1+id%2],total,created_at from orders where status='served';
update shop_tables set opened_at=now() where id in(select table_id from orders where status<>'served');
