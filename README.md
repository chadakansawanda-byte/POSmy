# Restaurant POS

Static page (`index.html`) and Supabase. No build step. Run `supabase/schema.sql`, `002_pos_v2.sql`, `003_split_roles.sql`, `004_password_login.sql` in order.

| Role | Link | Can do |
|---|---|---|
| Customer | table QR `/?t=<token>` | order, track, call staff |
| Staff | `/#<gate>` + staff password | tables, orders, payment, receipt, close day |
| Owner | `/#<gate>` + owner password | sales, monthly report, Excel, menu, tables and QR, settings |

Gate: `select code from gate;`. Opening the site without it shows only a scan-the-QR message.

## Not built yet
Split payment, merge tables, VAT, discounts, cash drawer counting, image upload (images are links).
