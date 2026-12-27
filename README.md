# Restaurant POS

Static page (`index.html`) and Supabase. No build step. Run `supabase/schema.sql`, `002_pos_v2.sql`, `003_split_roles.sql` in order.

| Role | Link | Can do |
|---|---|---|
| Customer | table QR `/?t=<token>` | order, track, call staff |
| Staff | `/?s=<cashier key>` | tables, orders, payment, receipt, close day |
| Owner | `/?s=<owner key>` | sales, monthly report, Excel, menu, tables and QR, settings |

Keys: `select role,key from staff_key;`. The owner settings page also shows the staff link. Keep links private.

## Not built yet
Split payment, merge tables, VAT, discounts, cash drawer counting, image upload (images are links).
