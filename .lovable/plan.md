# Meal prep choices with minimal visual changes

## Goal
Keep the existing meal-prep presentation and image treatment, but remove predetermined meals from the 5-, 10- and 14-meal packages. Customers choose their own meals using the categories already supplied.

## What stays unchanged
- Existing card layout, photos, image proportions, colours, fonts and service navigation.
- Corporate catering, weddings and specialised meal-prep cards.
- Existing page addresses and SEO.

## Implementation order
1. Keep the three package cards, showing the package name, meal count and price: Starter — 5 meals — KES 4,500; Standard — 10 meals — KES 6,800; Extended — 14 meals — KES 9,500. Remove preset dish lists from these meal-prep cards only. Keep genuine service information, without implying any meal has already been selected.
2. Make each package action open a compact meal-choice area within the same page. Start with no selected dishes. Retain the card images rather than introducing a new visual design.
3. Organise the supplied dishes into Carbohydrates & starches, Chapati menu, Traditional Kenyan foods, Proteins, and Greens and vegetables. Allow repeated dishes with quantity controls; categories are for browsing, not dietary restrictions. Offer the supplied preparation options for proteins and an optional preparation-request field.
4. Show the selected meal count and automatically display the matching price at 5, 10 or 14 meals. For other counts, show how many selections are needed to complete the chosen package; do not invent intermediate prices. Let customers change packages without automatically selecting dishes.
5. Carry the selected dishes, quantities, protein preparation styles and requests into online ordering and the WhatsApp message. Preserve secure server-calculated package pricing and avoid losing the selection details when the same package is ordered with different choices.

## Technical details
- The current service cards are rendered by `ServicesView` and `ServiceTier`; the cards currently display each tier's `features` and their cart action adds the plan immediately.
- Apply meal-prep-specific rendering and selection behaviour; keep other service categories on their existing path.
- `Admin → Services` currently edits tier names, prices, notes, features and photos. Keep those controls usable, while ensuring meal-prep cards do not present preset dishes as customer selections.
- The current cart line holds only ID, name, price and quantity. Add explicit selection details only as needed, and carry them through checkout and saved orders without trusting browser-supplied prices.
- Before changing checkout integration, inspect server pricing and order storage to determine the smallest compatible change. No schema changes unless storing the selections requires them.

## Verification
- Test empty initial selections, repeated dishes and preparation choices.
- Test the exact 5/10/14 package prices and incomplete counts.
- Check that two differently customised orders of the same package retain their own choices.
- Check online-order and WhatsApp summaries, without charging a real payment.
- Compare phone and desktop views to confirm the existing card and image design remains intact and other service categories are unaffected.
