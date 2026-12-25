# CMS-editable meal-prep categories

## Goal
Let Foi edit the categories and dishes in **Choose your meals** without changing the existing meal-prep images, cards, colours or package prices.

## Confirmed current setup
- The five meal categories and their dish lists are defined in `src/lib/meal-prep.ts` and rendered by `MealPrepBuilder`.
- Preparation controls currently depend on a category being named “Proteins”. Checkout validates against those same fixed lists.
- Admin → Page text already saves editable sections, including the corporate spread categories, into `page_sections`.
- The CMS schema script defines public reads and admin-only writes for that table. Live permissions have not been checked for this request.

## Implementation
1. **Add a “Meal prep — categories and dishes” panel in Admin → Page text.**
   - Start with the current five categories and all their dishes.
   - Allow adding, renaming, removing and reordering categories.
   - Edit each category’s dishes as one dish per line, retaining their entered order.
   - Include a “Require preparation choice” setting for each category, initially enabled only for Proteins. Renaming Proteins must not remove its preparation selector.
   - Validate non-empty category names and dish lists, length limits and duplicate names before saving. Allow the same dish in different categories, as in the current menu.
   - Keep the existing six preparation styles unchanged.
2. **Connect the existing meal picker to saved categories.**
   - Use the saved categories and dish order without restyling the picker or package cards.
   - Use the current categories when no custom configuration has been saved. Show a retry message on a failed load rather than silently replacing saved choices.
   - Keep choices empty initially and retain free mixing, repeated dishes, preparation requests and WhatsApp summaries.
3. **Keep checkout validation aligned with the CMS.**
   - Read the authoritative saved configuration on the server and validate selected categories, dishes and required preparation against it.
   - Reject removed or renamed choices in an older cart with a clear message asking the customer to update their selections; leave already-placed orders unchanged.
   - Preserve package pricing: 5 meals KES 4,500; 10 meals KES 6,800; 14 meals KES 9,500. No browser-supplied configuration or price determines the charge.
4. **Verify the editing and ordering flow.**
   - Add tests for saved-category validation, renamed preparation categories, repeated dishes across categories, removed choices and unchanged package totals.
   - Check desktop and phone displays and confirm the public page shows saved changes after refresh.
   - Exercise save/reload as an admin if an authenticated admin session is available; otherwise explicitly report that live admin saving remains unverified.

## Technical details
- Store configuration in the existing `page_sections` table under `page_slug: services`, `section_key: meal-prep-categories`, using the existing CMS saving and query-invalidation pattern.
- Add a shared configuration schema and configuration-aware meal-selection validation used by the picker and server pricing.
- Update the current fixed-list validation in `meal-prep.ts` and the pricing path in `cart-pricing.ts` / `paystack-orders.server.ts` so newly added dishes are accepted safely.
- No new tables or schema migration are planned. Retain the project’s existing external Supabase connection and admin permissions.

## Unchanged
Public navigation, page addresses, SEO, photos, brand styling, cart operations, payments, POS and inventory behaviour stay as they are.
