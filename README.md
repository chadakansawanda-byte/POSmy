# Restaurant POS (core)

Static page (`index.html`) and Supabase (`supabase/schema.sql`). No build step.

## Make the first owner
1. In Supabase, open Authentication, then Users, then add a user.
2. Run: `insert into staff select id,'เจ้าของร้าน','owner' from auth.users where email='you@example.com';`
3. Open the site, sign in, add the menu, and make QR codes from the table links.

## Not built yet
Menu options, images, call staff, move or merge tables, split payment, VAT, discounts, receipts, printing, cash drawer closing, reports, exports.
