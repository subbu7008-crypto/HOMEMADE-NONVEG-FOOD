HOMEMADE NONVEG FOOD – SUPABASE WEBSITE CONNECTION PACKAGE

Contains:
- index.html: customer ordering website, owner login, menu management, realtime orders, daily report.
- supabase_checkout_setup.sql: secure checkout RPC + Realtime setup.
- supabase/functions/create-order/index.ts: Edge Function for trusted checkout.
- manifest.json and sw.js: PWA install support.

1) Configure browser connection:
Open index.html in a text editor. Replace:
PASTE_PROJECT_URL
PASTE_PUBLISHABLE_KEY
with the Project URL and publishable key from Supabase. The publishable key is safe for browser use when RLS is enabled. NEVER put service_role/secret keys in this file.

2) Database:
Run supabase_checkout_setup.sql in Supabase SQL Editor after your earlier schema SQL.

3) Deploy Edge Function:
Install Supabase CLI, then from this folder run:
  supabase login
  supabase link --project-ref YOUR_PROJECT_REF
  supabase functions deploy create-order
Supabase provides SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to hosted Edge Functions. Keep service-role credentials server-side only.

4) Owner:
Your owner account must exist in Authentication and have a row in public.owner_profiles with role='owner'. The website checks this before displaying the dashboard.

5) Hosting:
Deploy index.html, manifest.json and sw.js to an HTTPS static host. PWA installation requires HTTPS. Test from a second phone.

Current business settings:
Owner contact +91 98853 28488; delivery areas Nizampet, Bachupally, Pragathi Nagar; delivery fee ₹50; pickup free; COD and cash pickup enabled; UPI deferred.
Menu prices: chicken curry with bone ₹420/kg; chicken fry with bone ₹550/kg. Other items remain unavailable until prices are added.

Not yet included:
Automatic WhatsApp notification requires WhatsApp Business Platform credentials and a server-side messaging integration. This package does not send WhatsApp messages automatically.
UPI gateway is not configured.
Daily profit is an estimate based on product food_cost and excludes packaging, gas, labour, wastage and overheads.
Before public launch, add rate limiting/CAPTCHA, privacy policy, terms, backup plan and end-to-end security testing.
