-- Removes mock orders and payments only. Menu and tables stay.
delete from payments where order_id in(select id from orders where key::text like '00000000-%');
delete from order_items where order_id in(select id from orders where key::text like '00000000-%');
delete from orders where key::text like '00000000-%';
