import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { currency, site, waLink } from "@/lib/site";
import { useCart } from "@/lib/cart";
import { Skeleton } from "@/components/CmsState";
import { MealPrepBuilder } from "@/components/MealPrepBuilder";
import { packageForTier } from "@/lib/meal-prep";
import pregnancyMeals from "@/assets/plan-family.jpg";
import weaningMeals from "@/assets/plan-plant.jpg";
import nutritionMeals from "@/assets/plan-lean.jpg";
import {
  imageOf,
  altOf,
  pageSectionsQuery,
  sectionContent,
  serviceCategories,
  serviceTiersQuery,
  servicesQuery,
  type ServiceCategory,
  type ServiceTierRow,
} from "@/lib/cms";

export type ServiceIntro = {
  eyebrow: string;
  bullets: string[];
  tags: string[];
  whatsapp: string;
};

export const serviceIntroDefaults: Record<ServiceCategory, ServiceIntro> = {
  corporate: {
    eyebrow: "Office food that arrives on time and tastes like home.",
    bullets: [
      "Clear per-head pricing",
      "Minimum order: 20 people",
      "Orders confirmed at least 24 hours ahead",
    ],
    tags: ["Kenyan classic", "Light & lean", "Plant forward"],
    whatsapp: `Hi ${site.name}! I'd like corporate catering for my team.`,
  },
  weddings: {
    eyebrow: "The food people remember, long after the speeches.",
    bullets: [
      "Generous, home-style menus",
      "Weddings need at least 6 weeks’ notice",
      "Private parties need 2 weeks’ notice",
    ],
    tags: ["Weddings", "Ruracios", "Birthdays", "Private parties"],
    whatsapp: `Hi ${site.name}! I'm planning a wedding and would like to talk about catering.`,
  },
  "meal-prep": {
    eyebrow: "Your week, cooked and portioned.",
    bullets: [
      "Cooked fresh and delivered weekly",
      "Sealed, labelled containers",
      "Adjusted for allergies and portion size",
    ],
    tags: ["Weekly", "Balanced", "Most popular", "Best value"],
    whatsapp: `Hi ${site.name}! I'd like help choosing a meal prep plan.`,
  },
};

export const defaultLabels: Record<ServiceCategory, string> = {
  corporate: "Corporate Catering",
  weddings: "Weddings & Private Events",
  "meal-prep": "Meal Prep Plans",
};

/** Dedicated, crawlable URL for each service category. */
export const servicePaths = {
  corporate: "/services/corporate",
  weddings: "/services/weddings",
  "meal-prep": "/services/meal-prep",
} as const;

const specialisedPlans = [
  {
    title: "Pregnancy & nursing",
    plan: "Pregnancy & nursing meal prep",
    image: pregnancyMeals,
    alt: "Portioned home-style meals with vegetables and protein",
    description: "Comforting, varied meals for expectant and nursing mums, planned around your preferences.",
    ingredients: "Chicken, beef or goat with arrowroot, sweet potato and mixed vegetables.",
  },
  {
    title: "Weaning little ones",
    plan: "Weaning meal prep",
    image: weaningMeals,
    alt: "Portioned vegetables, sweet potato and chickpeas for meal preparation",
    description: "Small-batch meals for babies starting solids, tailored to their age, stage and foods already introduced.",
    ingredients: "Soft vegetables and gentle textures, discussed with you before we cook.",
  },
  {
    title: "Clean nutrition",
    plan: "Clean nutrition meal prep",
    image: nutritionMeals,
    alt: "Chicken, vegetables and grains served as a balanced meal",
    description: "Protein-forward plates built for your routine, portions and food preferences.",
    ingredients: "Chicken, beef or goat with complex starches, French beans, broccoli or cauliflower.",
  },
] as const;

export function ServicesView({ category }: { category: ServiceCategory }) {
  const [mealTarget, setMealTarget] = useState<number | null>(null);
  const services = useQuery(servicesQuery);
  const tiers = useQuery(serviceTiersQuery);
  const sections = useQuery(pageSectionsQuery("services"));

  const intro = sectionContent<ServiceIntro>(
    sections.data,
    category,
    serviceIntroDefaults[category],
  );
  const activeService = services.data?.find((s) => s.category === category);
  const activeTiers = (tiers.data ?? []).filter((t) => t.service_category === category);
  const label = activeService?.name ?? defaultLabels[category];

  return (
    <section className="container-page pb-12 md:pb-20">
      <div className="flex flex-wrap items-baseline gap-x-1 gap-y-1 px-0.5 pt-[26px] pb-[14px]">
        <h1 className="font-serif-eyebrow">{label} in Nairobi</h1>
        <span className="font-serif-eyebrow-sub text-primary" aria-hidden="true">〜</span>
        <p className="font-serif-eyebrow-sub">Pick a category to see the menus and pricing.</p>
      </div>

      <div className="animate-fade-up overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <nav aria-label="Service categories" className="grid grid-cols-3 border-b border-border">
          {serviceCategories.map((id) => {
            const service = services.data?.find((s) => s.category === id);
            const selected = id === category;
            const name = service?.name ?? defaultLabels[id];
            return (
              <Link
                key={id}
                to={servicePaths[id]}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "group relative isolate block min-h-[112px] overflow-hidden border-r border-border p-3 text-left transition-all duration-300 ease-out last:border-r-0 sm:min-h-[148px] sm:p-5",
                  selected ? "text-primary-foreground" : "text-primary-foreground/80",
                )}
              >
                {service && (
                  <img
                    src={imageOf(service)}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    width={1024}
                    height={640}
                    className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                )}
                <span
                  className={cn(
                    "absolute inset-0 -z-10 bg-foreground transition-opacity duration-300 ease-out",
                    selected ? "opacity-70" : "opacity-55",
                  )}
                />
                <span className="flex h-full flex-col justify-between gap-3">
                  <span
                    className={cn(
                      "h-2.5 w-2.5 rounded-full border border-primary-foreground",
                      selected && "bg-primary",
                    )}
                    aria-hidden="true"
                  />
                  <span className="font-display text-[13px] leading-tight font-semibold sm:text-base">
                    {name}
                  </span>
                </span>
              </Link>
            );
          })}
        </nav>

        <div key={category} className="animate-swap-in p-4 sm:p-6 lg:p-8">
          <p className="label-caps text-primary">{label}</p>
          <h2 className="mt-2 font-display text-xl font-semibold sm:text-2xl">{intro.eyebrow}</h2>
          <ul className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-7">
            {intro.bullets.map((bullet) => (
              <li key={bullet} className="font-serif-eyebrow-sub flex items-start gap-2 text-foreground">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {tiers.isLoading
              ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-96" />)
              : activeTiers.map((tier, index) => (
                  <ServiceTier key={tier.id} tier={tier} delay={index * 60} onChooseMeals={category === "meal-prep" ? (count) => {
                    setMealTarget(count);
                    requestAnimationFrame(() => {
                      const heading = document.getElementById("meal-choice-heading");
                      heading?.scrollIntoView({ block: "start" });
                      heading?.focus({ preventScroll: true });
                    });
                  } : undefined} />
                ))}
          </div>
          {category === "meal-prep" && mealTarget !== null && <MealPrepBuilder tiers={activeTiers} initialCount={mealTarget} />}
        </div>

        <div className="flex flex-col gap-4 border-t border-border bg-secondary/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <ul className="flex flex-wrap gap-2">
            {intro.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a
              href={waLink(intro.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ask about ${label} on WhatsApp`}
              className="label-caps inline-flex min-h-[48px] items-center justify-center rounded-full bg-whatsapp px-5 text-whatsapp-foreground transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.97]"
            >
              Ask a question
            </a>
            <Link
              to="/order"
              className="label-caps inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 text-primary-foreground transition-all duration-200 ease-out hover:bg-primary-deep hover:scale-[1.02] active:scale-[0.97]"
            >
              Order online
            </Link>
          </div>
        </div>
      </div>

      {category === "meal-prep" && (
        <div className="border-t border-border py-12 md:py-16">
          <p className="label-caps text-primary">Made around you</p>
          <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Specialised meal prep</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Tell us who we’re cooking for and what works for them. Every plan is made to order, with a price agreed before we cook.
          </p>
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {specialisedPlans.map((plan) => (
              <article key={plan.plan} className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card">
                <div className="aspect-[4/3] overflow-hidden bg-secondary">
                  <img
                    src={plan.image}
                    alt={plan.alt}
                    loading="lazy"
                    decoding="async"
                    width={1024}
                    height={1024}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl font-semibold">{plan.title}</h3>
                  <p className="mt-2 text-muted-foreground">{plan.description}</p>
                  <p className="mt-3 text-sm text-foreground">{plan.ingredients}</p>
                  <Link
                    to="/quote"
                    search={{ plan: plan.plan }}
                    className="label-caps mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 text-primary-foreground transition-all duration-200 ease-out hover:bg-primary-deep"
                  >
                    Request a tailored plan
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-5 text-sm text-muted-foreground">
            For baby meals, please share your child’s age, known allergies and any guidance from your healthcare professional. Meals are not medical advice.
          </p>
        </div>
      )}
    </section>
  );
}

function ServiceTier({ tier, delay, onChooseMeals }: { tier: ServiceTierRow; delay: number; onChooseMeals?: ((count: number) => void) | undefined }) {
  const { add } = useCart();
  const mealPackage = tier.service_category === "meal-prep" ? packageForTier(tier.name) : undefined;
  const price = mealPackage?.price ?? Number(tier.price);

  return (
    <article
      className="animate-fade-up group flex flex-col overflow-hidden rounded-2xl border border-border bg-background"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="aspect-[16/10] overflow-hidden bg-secondary/60">
        <img
          src={imageOf(tier)}
          alt={altOf(tier, `${tier.name} — ${currency(price)} ${tier.unit ?? ""}`.trim())}
          loading="lazy"
          decoding="async"
          sizes="(min-width: 768px) 33vw, 100vw"
          width={1024}
          height={640}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-lg font-semibold">{tier.name}</h3>
        <p className="mt-1 text-sm">
          <span className="font-display font-semibold text-primary">{currency(price)}</span>{" "}
          <span className="text-muted-foreground">{tier.unit}</span>
        </p>
        {tier.note && tier.service_category !== "meal-prep" && <p className="mt-1 text-xs text-muted-foreground">{tier.note}</p>}
        <ul className="mt-4 space-y-2 text-sm">
          {(tier.service_category === "meal-prep" ? ["Choose your own meals", "Freshly cooked and portioned", "Tell us how you like them prepared"] : tier.features).map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {onChooseMeals ? <button type="button" onClick={() => onChooseMeals(mealPackage?.meals ?? 5)} className="label-caps mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 text-primary-foreground transition-all duration-200 ease-out hover:bg-primary-deep">Choose meals</button> : tier.cta_type === "cart" ? (
          <button
            type="button"
            onClick={() => {
              add({ id: `plan-${tier.id}`, name: `${tier.name} plan`, price });
              toast.success(`${tier.name} added to your order`);
            }}
            className="label-caps mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 text-primary-foreground transition-all duration-200 ease-out hover:bg-primary-deep hover:scale-[1.02] active:scale-[0.97]"
          >
            Order plan
          </button>
        ) : (
          <Link
            to="/quote"
            className="label-caps mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 text-primary-foreground transition-all duration-200 ease-out hover:bg-primary-deep hover:scale-[1.02] active:scale-[0.97]"
          >
            Request a quote
          </Link>
        )}
      </div>
    </article>
  );
}
