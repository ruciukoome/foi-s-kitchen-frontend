import { z } from "zod";

export const mealPackages = [
  { name: "Starter", meals: 5, price: 4500 },
  { name: "Standard", meals: 10, price: 6800 },
  { name: "Extended", meals: 14, price: 9500 },
] as const;

// Default choices until Foi saves a CMS configuration, not the public menu catalogue.
export const mealCategories = [
  { name: "Carbohydrates & starches", dishes: ["Steamed rice", "Pilau", "Biryani", "Vegetable rice", "Coconut rice", "Brown rice", "French fries", "Potato wedges", "Sweet-potato fries", "Boiled and fried arrow roots (nduma)", "Mukimo", "Matoke", "Ugali", "Githeri", "Cassava", "Boiled sweet potatoes", "Millet and sorghum ugali"] },
  { name: "Chapati menu", dishes: ["Plain chapati", "Soft layered chapati", "Brown chapati", "Wholemeal chapati", "Stuffed vegetable chapati", "Chapati served with beans", "Chapati served with ndengu", "Chapati served with beef or chicken stew"] },
  { name: "Traditional Kenyan foods", dishes: ["Mukimo", "Githeri", "Irio", "Muthokoi", "Mashed sweet potatoes", "Boiled arrow roots", "Boiled cassava", "Matoke", "Ugali", "Traditional millet ugali", "Njahi", "Kunde", "Managu", "Terere", "Mchicha"] },
  { name: "Proteins", dishes: ["Chicken", "Beef", "Minced meat", "Pork", "Goat", "Liver", "Fish"] },
  { name: "Greens and vegetables", dishes: ["Steamed cabbage", "Mixed vegetables", "Sukuma wiki", "Spinach", "Managu", "Kunde", "Terere", "Mchicha", "Kachumbari", "Garden salad", "Avocado salad"] },
] as const;
export const preparationStyles = ["Dry fry", "Wet fry", "Stir-fry", "Curry", "Grilled", "Stewed"] as const;

export const mealCategoryConfigSchema = z.object({
  categories: z.array(z.object({
    name: z.string().trim().min(1, "Enter a category name.").max(60),
    dishes: z.array(z.string().trim().min(1).max(80)).min(1, "Add at least one dish.").max(100),
    requiresPreparation: z.boolean(),
  })).min(1, "Add at least one category.").max(20),
}).superRefine(({ categories }, ctx) => {
  const names = new Set<string>();
  categories.forEach((category, index) => {
    const name = category.name.toLowerCase();
    if (names.has(name)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["categories", index, "name"], message: "Category names must be unique." });
    names.add(name);
    const dishes = category.dishes.map((dish) => dish.toLowerCase());
    if (new Set(dishes).size !== dishes.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["categories", index, "dishes"], message: "Remove duplicate dishes within this category." });
  });
});
export type MealCategoryConfig = z.infer<typeof mealCategoryConfigSchema>;
export const defaultMealCategoryConfig: MealCategoryConfig = {
  categories: mealCategories.map((category) => ({ name: category.name, dishes: [...category.dishes], requiresPreparation: category.name === "Proteins" })),
};
export function resolveMealCategoryConfig(content: unknown): MealCategoryConfig {
  return content === undefined ? defaultMealCategoryConfig : mealCategoryConfigSchema.parse(content);
}
const mealChoiceFields = z.object({
  category: z.string().max(60),
  dish: z.string().max(80),
  qty: z.number().int().min(1).max(14),
  preparation: z.enum(preparationStyles).optional(),
});
export type MealChoice = z.infer<typeof mealChoiceFields>;
export function createMealChoiceSchema(config: MealCategoryConfig) {
  return mealChoiceFields.superRefine((choice, ctx) => {
    const category = config.categories.find((c) => c.name === choice.category);
    if (!category || !category.dishes.includes(choice.dish)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "These meal choices have changed. Please update your selections on the Meal Prep page." });
    }
    if (category?.requiresPreparation && !choice.preparation) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose how to prepare this meal." });
    }
    if (category && !category.requiresPreparation && choice.preparation) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Preparation styles do not apply to this category." });
    }
  });
}
// Request-shape validation only; authoritative category validation happens in server pricing.
export const mealPrepInputSchema = z.object({
  choices: z.array(mealChoiceFields).min(1).max(14),
  notes: z.string().trim().max(300),
});
export function createMealPrepSchema(config: MealCategoryConfig) {
  return z.object({
    choices: z.array(createMealChoiceSchema(config)).min(1).max(14),
    notes: z.string().trim().max(300),
  }).superRefine((selection, ctx) => {
    if (!packageForCount(mealCount(selection.choices))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose exactly 5, 10 or 14 meals." });
    }
  });
}
export const mealChoiceSchema = createMealChoiceSchema(defaultMealCategoryConfig);
export const mealPrepSchema = createMealPrepSchema(defaultMealCategoryConfig);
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
