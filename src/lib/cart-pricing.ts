import { mealCount, mealPlanName, createMealPrepSchema, defaultMealCategoryConfig, type MealCategoryConfig, packageForCount, packageForTier, planTierId, type MealPrepSelection } from "./meal-prep";

export type CheckoutLine = { id: string; qty: number; mealPrep?: MealPrepSelection | undefined };
export type PricedLine = { id: string; name: string; qty: number; price: number; mealPrep?: MealPrepSelection };
export type PriceRow = { id: string; name: string; price: number; service_category?: string };
export type CartPriceResult = { ok: true; items: PricedLine[]; total: number } | { ok: false; error: string };

/** Caller supplies authoritative database rows, never browser prices/names. */
export function priceCartRows(lines: CheckoutLine[], menu: PriceRow[], tiers: PriceRow[], config: MealCategoryConfig = defaultMealCategoryConfig): CartPriceResult {
  const items: PricedLine[] = [];
  for (const line of lines) {
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 500) return { ok: false, error: "Please check your cart quantities." };
    const tierId = planTierId(line.id);
    const row = tierId === null ? menu.find((r) => r.id === line.id) : tiers.find((r) => r.id === tierId);
    if (!row || !Number.isFinite(Number(row.price)) || Number(row.price) <= 0) return { ok: false, error: "Some items in your cart are no longer available. Please refresh your cart." };
    if (tierId !== null && row.service_category === "meal-prep") {
      const parsed = createMealPrepSchema(config).safeParse(line.mealPrep);
      if (!parsed.success) return { ok: false, error: "Your meal choices have changed or are incomplete. Please update them on the Meal Prep page before paying." };
      const plan = packageForCount(mealCount(parsed.data.choices));
      if (!plan || packageForTier(row.name)?.meals !== plan.meals || Number(row.price) !== plan.price) return { ok: false, error: "This meal package has changed. Please choose your package again." };
      items.push({ id: line.id, name: mealPlanName(parsed.data), qty: line.qty, price: Number(row.price), mealPrep: parsed.data });
    } else {
      if (line.mealPrep) return { ok: false, error: "Please choose a meal-prep package for these selections." };
      items.push({ id: line.id, name: row.name, qty: line.qty, price: Number(row.price) });
    }
  }
  return { ok: true, items, total: items.reduce((sum, i) => sum + i.price * i.qty, 0) };
}
