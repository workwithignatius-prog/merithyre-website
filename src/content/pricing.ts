import {
  FileCheck2,
  History,
  Lock,
  Mic,
  ScanSearch,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

/*
 * Pricing, matching the billing page in the MeritHyre app (Starter, Growth, Scale,
 * Enterprise, plus monthly add-ons). Prices, plans, add-ons, FAQs and the pricing labels
 * live in cms.json under `pricing` (edited in WordPress, see src/content/cms.ts); the
 * pricing page, the recruiter slider, the "from $…" copy and the structured data all follow.
 */
import { cms, type CmsContent, type CmsLink, type CmsPlan } from "./cms";

/** cms.json `pricing`, with the copy the pricing page adds to the plan data. */
type Pricing = Omit<CmsContent["pricing"], "plans" | "enterprise"> & {
  plans: (CmsPlan & { cta: CmsLink })[];
  enterprise: CmsContent["pricing"]["enterprise"] & {
    priceLabel: string;
    fromLabel: string;
    terms: string;
    cta: CmsLink;
    quoteNote: string;
  };
  /** The free trial every self-serve plan starts with (shown above the plans). */
  trial: {
    name: string;
    tag: string;
    blurb: string;
    cta: CmsLink;
  };
  notes: string[];
};

const pricing = cms.pricing as Pricing;

/** Free credit every new account gets to try MeritHyre. */
export const trialCredit = pricing.trialCredit;

/** The free trial every self-serve plan starts with: credit to spend on any feature. */
export const trialPlan = {
  name: pricing.trial.name,
  price: 0,
  credit: trialCredit,
  blurb: pricing.trial.blurb,
  cta: pricing.trial.cta.text,
  href: pricing.trial.cta.href,
  tag: pricing.trial.tag,
  features: pricing.trialFeatures,
};

/** Monthly or annual billing. Annual is about 20% less than paying monthly. */
export type Billing = "monthly" | "annual";

export type PaidPlan = {
  id: "starter" | "growth" | "scale";
  name: string;
  blurb: string;
  /** Price per month when billed monthly. */
  monthly: number;
  /** Effective price per month when billed annually (charged once a year). */
  annual: number;
  /** Users included; the recruiter slider recommends the smallest plan that fits. */
  users: number;
  tag?: string;
  featured?: boolean;
  features: string[];
  /** The plan's button. */
  cta: CmsLink;
  /** The plan's cms.json path ("pricing.plans.<n>"), for the visual editor. */
  path: string;
};

/** Self-serve plans (Starter, Growth, Scale), smallest first. */
export const paidPlans: PaidPlan[] = pricing.plans
  .map((plan, i) => ({ ...plan, tag: plan.tag || undefined, featured: plan.featured || undefined, path: `pricing.plans.${i}` }))
  .sort((a, b) => a.users - b.users);

/** Sold through sales on an annual contract. */
export const enterprisePlan = { id: "enterprise" as const, ...pricing.enterprise };

/** Recurring add-ons, bought in the app on top of any plan. Prices per month. */
export const addOns = pricing.addOns;

/** The lowest list prices, for "from" copy around the site. */
export const fromPrice = { monthly: paidPlans[0].monthly, annual: paidPlans[0].annual };

/** The smallest self-serve plan that fits `users`, or null when only Enterprise does. */
export function planForUsers(users: number) {
  return paidPlans.find((p) => users <= p.users) ?? null;
}

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/**
 * A plan's "Start free trial" address: the sign-up link with the chosen plan and billing, so the
 * app can put the account on that plan when the trial ends (?plan=growth&billing=annual).
 */
export function trialHref(href: string, plan: PaidPlan["id"], billing: Billing) {
  try {
    const url = new URL(href);
    url.searchParams.set("plan", plan);
    url.searchParams.set("billing", billing);
    return url.toString();
  } catch {
    return href; // not a full address (edited to a page on this site): leave it as it is
  }
}

/** Icons for the "every plan" grid (cms.json pages.pricing.everyPlan.items[].icon). */
export const includedIcons: Record<string, LucideIcon> = {
  sourcing: ScanSearch,
  screening: SlidersHorizontal,
  interviews: Mic,
  reports: FileCheck2,
  approval: Lock,
  audit: History,
};

export const includedEverywhere: { title: string; body: string; icon: LucideIcon }[] = cms.pages.pricing.everyPlan.items.map(
  (f) => ({ title: f.title, body: f.body, icon: includedIcons[f.icon] ?? ScanSearch }),
);

export const pricingFaqs: { q: string; a: string }[] = pricing.faqs;
