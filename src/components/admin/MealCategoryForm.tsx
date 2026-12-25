import { useState } from "react";
import { Field, TextArea, TextInput } from "@/components/admin/Fields";
import { mealCategoryConfigSchema, resolveMealCategoryConfig, type MealCategoryConfig } from "@/lib/meal-prep";
import { outlineButtonClass, primaryButtonClass } from "@/lib/ui";

export function MealCategoryForm({ content, onSave }: { content: unknown; onSave: (config: MealCategoryConfig) => Promise<boolean | void> }) {
  let config: MealCategoryConfig | undefined;
  try { config = resolveMealCategoryConfig(content); } catch { /* Never overwrite malformed saved content with defaults. */ }
  const [value, setValue] = useState(() => config?.categories.map((category, index) => ({ ...category, key: `category-${index}`, text: category.dishes.join("\n") })) ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  if (!config) return <p role="alert">The saved meal categories couldn't be read. Please contact your site administrator before editing.</p>;
  const update = (key: string, patch: Partial<(typeof value)[number]>) => {
    setSaved(false);
    setValue((prev) => prev.map((category) => category.key === key ? { ...category, ...patch } : category));
  };
  function move(index: number, delta: number) {
    setSaved(false);
    setValue((prev) => {
      const next = [...prev];
      const current = next[index], other = next[index + delta];
      if (current && other) { next[index] = other; next[index + delta] = current; }
      return next;
    });
  }
  return <form className="flex flex-col gap-4" onSubmit={async (event) => {
    event.preventDefault();
    setError(""); setSaved(false);
    const parsed = mealCategoryConfigSchema.safeParse({ categories: value.map((category) => ({ name: category.name, dishes: category.text.split("\n").map((dish) => dish.trim()).filter(Boolean), requiresPreparation: category.requiresPreparation })) });
    if (!parsed.success) { setError(parsed.error.issues.map((issue) => issue.message).join(" ")); return; }
    setSaving(true);
    try { const result = await onSave(parsed.data); if (result === false) setError("Your categories weren't saved. Please try again."); else setSaved(true); }
    catch { setError("Your categories weren't saved. Please try again."); }
    finally { setSaving(false); }
  }}>
    <p className="text-base text-muted-foreground">Edit the choices customers see in meal prep. Package prices and photos stay the same. Renamed or removed choices in older carts will need to be selected again.</p>
    <fieldset disabled={saving} className="flex flex-col gap-4">
      {value.map((category, index) => <section key={category.key} aria-label={`Meal category ${index + 1}`} className="flex flex-col gap-4 rounded-xl border border-border p-4">
        <Field label="Category name"><TextInput maxLength={60} value={category.name} onChange={(event) => update(category.key, { name: event.target.value })} /></Field>
        <Field label="Dishes (one per line)"><TextArea rows={6} value={category.text} onChange={(event) => update(category.key, { text: event.target.value })} /></Field>
        <label className="flex min-h-11 items-center gap-3 text-base"><input type="checkbox" checked={category.requiresPreparation} onChange={(event) => update(category.key, { requiresPreparation: event.target.checked })} />Require preparation choice</label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={outlineButtonClass} disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
          <button type="button" className={outlineButtonClass} disabled={index === value.length - 1} onClick={() => move(index, 1)}>Move down</button>
          <button type="button" className={outlineButtonClass} onClick={() => { setSaved(false); setValue((prev) => prev.filter((item) => item.key !== category.key)); }}>Remove category</button>
        </div>
      </section>)}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={outlineButtonClass} onClick={() => { setSaved(false); setValue((prev) => [...prev, { key: crypto.randomUUID(), name: "", dishes: [], text: "", requiresPreparation: false }]); }}>Add category</button>
        <button type="submit" className={primaryButtonClass}>{saving ? "Saving…" : "Save meal categories"}</button>
      </div>
    </fieldset>
    {error && <p role="alert" className="text-base">{error}</p>}
    {saved && <p role="status" className="text-base">Meal categories saved.</p>}
  </form>;
}
