# Restaurant POS (core)

Static page (`index.html`) and Supabase (`supabase/schema.sql`). No build step.

## Staff access
There is no login. Run `select key from staff_key;` and open `/?s=<key>`. Keep this link private. To change it, run `update staff_key set key=gen_random_uuid();`.

## Not built yet
Split payment, merge tables, VAT, discounts, cash drawer counting, image upload (images are links).
Run `supabase/schema.sql` then `supabase/002_pos_v2.sql`.
