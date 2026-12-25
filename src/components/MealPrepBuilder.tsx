import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { pageSectionsQuery, type ServiceTierRow } from "@/lib/cms";
import { resolveMealCategoryConfig, createMealPrepSchema, mealCount, mealPackages, mealPlanName, mealSummary, packageForCount, packageForTier, preparationStyles, type MealChoice } from "@/lib/meal-prep";
import { currency, site, waLink } from "@/lib/site";
import { outlineButtonClass, primaryButtonClass } from "@/lib/ui";

export function MealPrepBuilder({ tiers, initialCount }: { tiers: ServiceTierRow[]; initialCount: number }) {
  const { add } = useCart();
  const sections = useQuery(pageSectionsQuery("services"));
  const saved = sections.data?.find((section) => section.section_key === "meal-prep-categories");
  let config;
  try { config = resolveMealCategoryConfig(saved?.content); } catch { /* Show a clear error instead of substituting defaults. */ }

  const [target, setTarget] = useState(initialCount);
  const [choices, setChoices] = useState<MealChoice[]>([]);
  const [notes, setNotes] = useState("");
  const [added, setAdded] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setTarget(initialCount); setAdded(false); }, [initialCount]);
  const count = mealCount(choices);
  const plan = packageForCount(count);
  const tier = plan ? tiers.find((t) => packageForTier(t.name)?.meals === plan.meals && Number(t.price) === plan.price) : undefined;
  const ready = Boolean(plan && tier && config && createMealPrepSchema(config).safeParse({ choices, notes }).success);
  const selection = { choices, notes };
  function change(dish: string, category: string, delta: number, preparation?: MealChoice["preparation"]) {
    setAdded(false);
    setChoices((prev) => {
      const match = (c: MealChoice) => c.dish === dish && c.category === category && c.preparation === preparation;
      const current = prev.find(match);
      if (delta > 0 && mealCount(prev) >= 14) return prev;
      if (!current && delta > 0) return [...prev, { dish, category, qty: 1, ...(preparation ? { preparation } : {}) }];
      return prev.map((c) => match(c) ? { ...c, qty: c.qty + delta } : c).filter((c) => c.qty > 0);
    });
  }
  if (sections.isPending) return <p role="status" className="mt-6 text-base">Setting out your meal choices…</p>;
  if (sections.isError || !config) return <div role="alert" className="mt-6 rounded-xl border border-border p-4">
    <p>We couldn't load your meal choices. Please try again.</p>
    <button type="button" className={outlineButtonClass} onClick={() => void sections.refetch()}>Retry meal choices</button>
  </div>;
  return <section aria-labelledby="meal-choice-heading" className="mt-6 rounded-2xl border border-border bg-background p-4 sm:p-6">
    <h3 id="meal-choice-heading" ref={heading} tabIndex={-1} className="scroll-mt-24 font-display text-xl font-semibold">Choose your meals</h3>
    <p className="mt-2 text-base text-muted-foreground">Mix and match any dishes. Repeat your favourites — nothing is picked for you.</p>
    <div className="mt-4 flex flex-wrap gap-2" aria-label="Meal package size">
      {mealPackages.map((p) => <button type="button" key={p.meals} aria-pressed={target === p.meals} className={target === p.meals ? primaryButtonClass : outlineButtonClass} onClick={() => { setTarget(p.meals); setAdded(false); }}>{p.meals} meals</button>)}
    </div>
    <div className="mt-5 border-y border-border py-4" role="status" aria-live="polite">
      <p className="font-display font-semibold">{count} meals selected{plan ? ` · ${plan.name} — ${currency(plan.price)}` : ""}</p>
      {!plan && <p className="mt-1 text-base text-muted-foreground">{count < target ? `Choose ${target - count} more to complete your ${target}-meal package.` : "Complete a 5-, 10- or 14-meal package to see your price."}</p>}
      {plan && !tier && <p className="mt-1 text-base">This package is not available for online ordering just now. You can still send your choices on WhatsApp.</p>}
    </div>
    <div className="mt-5 space-y-3">
      {config.categories.map((category) => <details key={category.name} className="rounded-xl border border-border bg-card">
        <summary className="min-h-12 cursor-pointer px-4 py-3 font-display font-semibold">{category.name}</summary>
        <ul className="divide-y divide-border px-4">
          {category.dishes.map((dish) => <MealChoiceRow key={dish} dish={dish} category={category.name} requiresPreparation={category.requiresPreparation} choices={choices} capped={count >= 14} change={change} />)}
        </ul>
      </details>)}
    </div>
    {choices.length > 0 && !createMealPrepSchema(config).safeParse(selection).success && plan && <p role="alert" className="mt-4 text-base">Your meal choices have changed or need a preparation choice. Remove any unavailable choices and choose again.</p>}
    {choices.length > 0 && <div className="mt-5">
      <h4 className="font-display font-semibold">Your choices</h4>
      <ul className="mt-2 space-y-2">{choices.map((c) => <li key={`${c.category}-${c.dish}-${c.preparation ?? ""}`} className="flex items-center justify-between gap-3 text-base">
        <span>{c.qty} × {c.dish}{c.preparation ? ` (${c.preparation})` : ""}</span>
        <button type="button" className="min-h-11 shrink-0 px-3 text-primary" aria-label={`Remove one ${c.dish}${c.preparation ? ` ${c.preparation}` : ""}`} onClick={() => change(c.dish, c.category, -1, c.preparation)}>Remove one</button>
      </li>)}</ul>
    </div>}
    <label className="mt-5 block text-base font-semibold" htmlFor="meal-prep-requests">Any preparation requests?</label>
    <textarea id="meal-prep-requests" rows={3} maxLength={300} value={notes} onChange={(e) => { setNotes(e.target.value); setAdded(false); }} className="mt-2 w-full rounded-xl border border-input bg-card p-3 text-base" placeholder="Tell us how you like your food." />
    <div className="mt-5 flex flex-wrap gap-3">
      <button type="button" className={`${primaryButtonClass} disabled:opacity-50`} disabled={!ready} onClick={() => {
        if (!tier || !plan) return;
        add({ id: `plan-${tier.id}~${crypto.randomUUID()}`, name: mealPlanName(selection), price: plan.price, mealPrep: selection });
        setAdded(true);
        toast.success(`${plan.name} meal choices added to your order`);
      }}>Add chosen meals to order</button>
      {plan && <a className={outlineButtonClass} href={waLink(`Hi ${site.name}! I'd like the ${plan.name} meal-prep package (${plan.meals} meals) — ${currency(plan.price)}.\n${mealSummary(selection)}`)} target="_blank" rel="noopener noreferrer">Order these meals on WhatsApp</a>}
      {added && <Link to="/order" className={outlineButtonClass}>View your order</Link>}
    </div>
  </section>;
}

function MealChoiceRow({ dish, category, requiresPreparation, choices, capped, change }: { dish: string; category: string; requiresPreparation: boolean; choices: MealChoice[]; capped: boolean; change: (dish: string, category: string, delta: number, preparation?: MealChoice["preparation"]) => void }) {
  const [preparation, setPreparation] = useState<MealChoice["preparation"]>();
  const protein = requiresPreparation;
  const qty = choices.find((c) => c.dish === dish && c.category === category && c.preparation === preparation)?.qty ?? 0;
  return <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
    <div className="min-w-0 text-base"><span>{dish}</span>
      {protein && <select aria-label={`Preparation for ${dish}`} value={preparation ?? ""} onChange={(e) => setPreparation(e.target.value as MealChoice["preparation"])} className="mt-2 block min-h-11 w-full rounded-lg border border-input bg-background px-2 text-base">
        <option value="">Choose preparation</option>{preparationStyles.map((p) => <option key={p}>{p}</option>)}
      </select>}
    </div>
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" disabled={qty === 0} aria-label={`Decrease ${dish} in ${category}`} className="grid h-11 w-11 place-items-center rounded-full border border-input disabled:opacity-40" onClick={() => change(dish, category, -1, preparation)}><Minus className="h-4 w-4" aria-hidden="true" /></button>
      <span className="w-5 text-center font-semibold" aria-label={`${dish} selected quantity`}>{qty}</span>
      <button type="button" disabled={capped || (protein && !preparation)} aria-label={`Add ${dish} in ${category}`} className="grid h-11 w-11 place-items-center rounded-full border border-input text-primary disabled:opacity-40" onClick={() => change(dish, category, 1, preparation)}><Plus className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  </li>;
}
