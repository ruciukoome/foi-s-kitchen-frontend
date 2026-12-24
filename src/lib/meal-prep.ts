import { z } from "zod";

export const mealPackages = [
  { name: "Starter", meals: 5, price: 4500 },
  { name: "Standard", meals: 10, price: 6800 },
  { name: "Extended", meals: 14, price: 9500 },
] as const;

// A fixed, owner-supplied selection list, not the public menu catalogue.
export const mealCategories = [
  { name: "Carbohydrates & starches", dishes: ["Steamed rice", "Pilau", "Biryani", "Vegetable rice", "Coconut rice", "Brown rice", "French fries", "Potato wedges", "Sweet-potato fries", "Boiled and fried arrow roots (nduma)", "Mukimo", "Matoke", "Ugali", "Githeri", "Cassava", "Boiled sweet potatoes", "Millet and sorghum ugali"] },
  { name: "Chapati menu", dishes: ["Plain chapati", "Soft layered chapati", "Brown chapati", "Wholemeal chapati", "Stuffed vegetable chapati", "Chapati served with beans", "Chapati served with ndengu", "Chapati served with beef or chicken stew"] },
  { name: "Traditional Kenyan foods", dishes: ["Mukimo", "Githeri", "Irio", "Muthokoi", "Mashed sweet potatoes", "Boiled arrow roots", "Boiled cassava", "Matoke", "Ugali", "Traditional millet ugali", "Njahi", "Kunde", "Managu", "Terere", "Mchicha"] },
  { name: "Proteins", dishes: ["Chicken", "Beef", "Minced meat", "Pork", "Goat", "Liver", "Fish"] },
  { name: "Greens and vegetables", dishes: ["Steamed cabbage", "Mixed vegetables", "Sukuma wiki", "Spinach", "Managu", "Kunde", "Terere", "Mchicha", "Kachumbari", "Garden salad", "Avocado salad"] },
] as const;
export const preparationStyles = ["Dry fry", "Wet fry", "Stir-fry", "Curry", "Grilled", "Stewed"] as const;

export const mealChoiceSchema = z.object({
  category: z.string().max(60),
  dish: z.string().max(80),
  qty: z.number().int().min(1).max(14),
  preparation: z.enum(preparationStyles).optional(),
}).superRefine((choice, ctx) => {
  const category = mealCategories.find((c) => c.name === choice.category);
  if (!category || !(category.dishes as readonly string[]).includes(choice.dish)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose a listed meal." });
  }
  if (choice.category === "Proteins" && !choice.preparation) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose how to prepare your protein." });
  }
  if (choice.category !== "Proteins" && choice.preparation) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Preparation styles apply to proteins." });
  }
});
export const mealPrepSchema = z.object({
  choices: z.array(mealChoiceSchema).min(1).max(14),
  notes: z.string().trim().max(300),
}).superRefine((selection, ctx) => {
  if (!packageForCount(mealCount(selection.choices))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose exactly 5, 10 or 14 meals." });
  }
});
export type MealChoice = z.infer<typeof mealChoiceSchema>;
export type MealPrepSelection = z.infer<typeof mealPrepSchema>;
export function mealCount(choices: MealChoice[]) {
  return choices.reduce((sum, choice) => sum + choice.qty, 0);
}
export function packageForCount(count: number) {
  return mealPackages.find((p) => p.meals === count);
}
export function packageForTier(name: string) {
  const normalized = name.trim().toLowerCase();
  return mealPackages.find((p) => normalized === p.name.toLowerCase() || normalized === `${p.meals} meals` || normalized === `${p.meals} meal plan`);
}
export function mealSummary(selection: MealPrepSelection) {
  return selection.choices.map((c) => `${c.qty} × ${c.dish}${c.preparation ? ` (${c.preparation})` : ""}`).join("; ") + (selection.notes ? `. Requests: ${selection.notes}` : "");
}
export function mealPlanName(selection: MealPrepSelection) {
  const plan = packageForCount(mealCount(selection.choices));
  return `${plan?.name ?? "Meal prep"} — ${plan?.meals ?? mealCount(selection.choices)} meals: ${mealSummary(selection)}`;
}
export function planTierId(id: string) {
  return id.startsWith("plan-") ? id.slice(5).split("~")[0] ?? "" : null;
}
