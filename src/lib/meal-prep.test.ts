import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mealCount, mealPrepSchema, packageForCount, packageForTier, preparationStyles, type MealPrepSelection } from "./meal-prep";
import { priceCartRows } from "./cart-pricing";

const selection = (qty: number): MealPrepSelection => ({ choices: [{ category: "Carbohydrates & starches", dish: "Pilau", qty }], notes: "" });
const tier = (name: string, price: number) => ({ id: "tier", name, price, service_category: "meal-prep" });
describe("Free-choice meal prep", () => {
  test("packages start empty, without an invented price", () => {
    assert.equal(mealCount([]), 0);
    assert.equal(packageForCount(0), undefined);
    assert.equal(mealPrepSchema.safeParse({ choices: [], notes: "" }).success, false);
  });
  for (const [count, name, price] of [[5, "Starter", 4500], [10, "Standard", 6800], [14, "Extended", 9500]] as const) {
    test(`${count} meals automatically cost KES ${price}`, () => {
      assert.equal(packageForCount(count)?.price, price);
      const result = priceCartRows([{ id: "plan-tier~custom", qty: 1, mealPrep: selection(count) }], [], [tier(`${count} Meals`, price)]);
      if (!result.ok) throw new Error(result.error);
      assert.equal(result.total, price);
      assert.match(result.items[0]!.name, new RegExp(name));
    });
  }
  test("intermediate counts cannot complete checkout", () => {
    for (const count of [1, 4, 6, 9, 11, 13, 15]) {
      assert.equal(packageForCount(count), undefined);
      assert.equal(mealPrepSchema.safeParse(selection(count)).success, false);
    }
  });
  test("repeated meals in one category are allowed without dietary constraints", () => {
    assert.equal(mealPrepSchema.safeParse(selection(14)).success, true);
    assert.equal(packageForTier("10 Meals")?.name, "Standard");
  });
  test("proteins accept all listed cooking styles and require a choice", () => {
    for (const preparation of preparationStyles) {
      assert.equal(mealPrepSchema.safeParse({ choices: [{ category: "Proteins", dish: "Beef", qty: 5, preparation }], notes: "" }).success, true);
    }
    assert.equal(mealPrepSchema.safeParse({ choices: [{ category: "Proteins", dish: "Beef", qty: 5 }], notes: "" }).success, false);
  });
  test("different customisations remain separate lines with their own requests", () => {
    const a = selection(5), b = { ...selection(5), notes: "Extra pepper" };
    const result = priceCartRows([{ id: "plan-tier~a", qty: 1, mealPrep: a }, { id: "plan-tier~b", qty: 2, mealPrep: b }], [], [tier("Starter", 4500)]);
    if (!result.ok) throw new Error(result.error);
    assert.equal(result.items.length, 2);
    assert.equal(result.total, 13500);
    assert.equal(result.items[0]!.mealPrep?.notes, "");
    assert.equal(result.items[1]!.mealPrep?.notes, "Extra pepper");
    assert.match(result.items[1]!.name, /Extra pepper/);
  });
  test("missing, unlisted, mismatched and repriced packages fail closed", () => {
    assert.equal(priceCartRows([{ id: "plan-tier", qty: 1 }], [], [tier("Starter", 4500)]).ok, false);
    assert.equal(priceCartRows([{ id: "plan-tier", qty: 1, mealPrep: selection(5) }], [], []).ok, false);
    assert.equal(priceCartRows([{ id: "plan-tier", qty: 1, mealPrep: selection(10) }], [], [tier("Starter", 4500)]).ok, false);
    assert.equal(priceCartRows([{ id: "plan-tier", qty: 1, mealPrep: selection(5) }], [], [tier("Starter", 1)]).ok, false);
    assert.equal(mealPrepSchema.safeParse({ choices: [{ category: "Proteins", dish: "Unknown", qty: 5, preparation: "Grilled" }], notes: "" }).success, false);
  });
  test("menu prices still come from authoritative rows", () => {
    const result = priceCartRows([{ id: "chapati", qty: 20 }], [{ id: "chapati", name: "Chapati", price: 50 }], []);
    if (!result.ok) throw new Error(result.error);
    assert.equal(result.total, 1000);
    assert.equal(priceCartRows([{ id: "unknown", qty: 1 }], [], []).ok, false);
  });
});
