# Restaurant POS

QR ordering and point of sale. Static HTML, CSS and JavaScript on Supabase. No build step.

**Website:** https://posmy-tank-pos.vercel.app (customers enter by scanning the table QR)

## Layout
```
index.html
css/style.css
js/common.js     Supabase client, helpers, PromptPay payload
js/customer.js   customer ordering page
js/staff.js      staff and owner pages
js/main.js       login and routing
supabase/migrations/   run 001 to 004 in order
supabase/seed.sql      optional mock data
supabase/unseed.sql    remove mock orders
```

## Setup
1. In the Supabase SQL editor run the migrations in order. Set real passwords in `004` first.
2. Optionally run `seed.sql`.
3. Set the project URL and publishable key in `js/common.js`.
4. Serve the folder with any static host. Locally: `python3 -m http.server`.

## Access
| Role | Link | Can do |
|---|---|---|
| Customer | table QR `/?t=<token>` | order, track, call staff |
| Staff | `/#<gate>` and staff password | tables, orders, payment, receipt, close day |
| Owner | `/#<gate>` and owner password | sales, monthly report, Excel, menu, tables and QR, settings |

Get the gate with `select code from gate;`. Never commit passwords, the gate or service keys.

## Not built yet
Split payment, merge tables, VAT, discounts, cash drawer counting, image upload (images are links).
