# Foi's Kitchen — CMS build roadmap

## POS additions
- [x] Mix standalone recipes into the dish picker and implement their ingredient deductions
- [x] Attach private purchase receipts to stock check-ins
- [x] Require a reason to remove accidental stock and preserve its history
- [x] Four rule tests pass; preview compiles and signed-out admin access redirects safely
- [ ] USER: apply docs/pos-enhancements-schema.sql after the inventory and POS scripts
- [ ] Verify a real off-menu sale, receipt readback and removal (blocked: external schema not applied and no admin session available)

## Dish detail poster layout
- [x] Full-screen wine-red stage, oversized title, overlapping ringed photo and curved white details
- [x] Check dish details and portion/cart flow at 390px and 1280px

## Specialised meal prep
- [x] Pregnancy & nursing, weaning, and clean nutrition cards with request-specific quotation links

- [x] Part 1: media bucket + MediaPicker + /admin/media
- [x] Part 2: catalog tables code (menu, services, tiers, plans, testimonials, gallery)
- [x] Part 3: page_sections + global business info (+ SiteInfoProvider wired in __root)
- [x] Part 4: seed script (scripts/seed-cms.ts) — uploads src/assets, fills every table
- [x] Part 5: public pages read from the database
- [x] Part 6: admin editor pages + /admin nav
- [x] Validate and normalize deployed account settings, with a safe server fallback
- [x] Complete Google and email-link PKCE sessions before redirecting
- [x] Add Google One Tap account chooser on sign-in/sign-up, with the existing Google button as fallback

- [x] Schema applied + seed run (38 photos, 12 menu items, 3 services, 9 tiers,
      3 plans, 4 reviews, 12 gallery items, 12 page sections)

## Sign-in routing hardening (2026-09-14)
- [x] Clear stale profile on account switch so customers are never routed to the admin dashboard
- [x] Post-profile-save "Go to home page" option on My Account
- [x] Column-level grants so customers cannot flip is_admin (needs re-run in Supabase SQL editor)

## Marketing & abandoned carts (2026-09-19)
- [x] docs/marketing-schema.sql — profiles.email + marketing_opt_in, admin read policy,
      newsletter_subscribers, abandoned_carts (RLS + grants)
- [x] Footer newsletter sign-up box
- [x] Order page saves a cart snapshot at the Details step, marks it converted on WhatsApp
- [x] /admin/marketing (contacts + CSV export) and /admin/carts (reminders)
- [ ] Run docs/marketing-schema.sql in the Supabase SQL editor (blocked: needs Foi)

## SEO (Sep 2026)
- [x] Per-route title/description/OG/Twitter/canonical via `src/lib/seo.ts`
- [x] JSON-LD: LocalBusiness/Restaurant, WebSite, Menu+MenuItem, Review+AggregateRating, Service, BreadcrumbList
- [x] Dedicated service URLs: /services/corporate, /services/weddings, /services/meal-prep (legacy ?category= redirects)
- [x] sitemap.xml generated at build (`npm run sitemap`), robots.txt disallows admin/account/auth
- [x] noindex on admin, account and auth routes
- [x] Service-area block on About + Contact; NAP consistent with CMS business details
- [ ] Register sitemap in Google Search Console + create Google Business Profile
- [ ] Add a precise street address in Admin → Page Text (improves local ranking)

- [x] Email option for orders/quotes via Resend (needs RESEND_API_KEY in Netlify env + verified domain; optional RESEND_FROM_ORDERS, RESEND_FROM_SUPPORT, ORDERS_INBOX, QUOTES_INBOX)

## Email / Resend
- [x] Admin Email settings page (/admin/settings): paste Resend API key, stored in admin_settings table; test-email button
- [x] Senders: orders@foiskitchen.com (orders), support@foiskitchen.com (quotes); env overrides RESEND_FROM_ORDERS / RESEND_FROM_SUPPORT / RESEND_API_KEY
- [x] Inboxes: orders@foiskitchen.com (orders), quotations@foiskitchen.com (quotes); env overrides ORDERS_INBOX / QUOTES_INBOX
- [ ] USER: run docs/email-settings-schema.sql in Supabase SQL editor
- [ ] USER: verify foiskitchen.com domain in Resend (until then emails only reach the Resend account email)
- [x] Website orders marked Preparing record a POS sale and deduct recipe stock (docs/order-stock-sync-schema.sql); per-dish stock usage editable in Admin → Menu

## Custom meal-prep packages
- [x] Keep existing images/cards and replace preset meals with empty customer choices
- [x] Carry choices through cart, online checkout and WhatsApp with secure package pricing
- [x] Verify package rules and phone/desktop ordering (17 tests; browser at 390px and 1280px; no real payment or email sent)

## CMS meal-prep categories
- [x] Add category/dish editor and connect saved choices to the existing picker
- [x] Validate checkout against saved categories; 23 rule tests pass; browser checks at 390px and 1280px with stubbed CMS data and isolated editor save/reload
- [ ] Verify live admin saving (blocked: external Supabase admin session unavailable; no real payment sent)
