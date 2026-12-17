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
 * Enterprise, plus monthly add-ons). Prices, plans, add-ons and FAQs are edited in
 * WordPress (Pricing screen, see src/content/cms.ts); the pricing page, the recruiter
 * slider, the "from $…" copy and the structured data all follow.
 */
import { cms } from "./cms";

/** Free credit every new account gets to try MeritHyre. */
export const trialCredit = cms.pricing.trialCredit;

/** The free trial: credit to spend on any feature. */
export const trialPlan = {
  name: "Free Trial",
  price: 0,
  credit: trialCredit,
  unit: "to start",
  blurb: `Get $${trialCredit} in free credit and spend it on any feature, on your own real roles.`,
  cta: "Start a Free Trial",
  href: "https://app.merithyre.ai/",
  tag: `$${trialCredit} free credit`,
  features: cms.pricing.trialFeatures,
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
};

/** Self-serve plans (Starter, Growth, Scale), smallest first. */
export const paidPlans: PaidPlan[] = cms.pricing.plans
  .map((plan) => ({ ...plan, tag: plan.tag || undefined, featured: plan.featured || undefined }))
  .sort((a, b) => a.users - b.users);

/** Sold through sales on an annual contract. */
export const enterprisePlan = { id: "enterprise" as const, ...cms.pricing.enterprise };

/** Recurring add-ons, bought in the app on top of any plan. Prices per month. */
export const addOns = cms.pricing.addOns;

/** The lowest list prices, for "from" copy around the site. */
export const fromPrice = { monthly: paidPlans[0].monthly, annual: paidPlans[0].annual };

/** The smallest self-serve plan that fits `users`, or null when only Enterprise does. */
export function planForUsers(users: number) {
  return paidPlans.find((p) => users <= p.users) ?? null;
}

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export const includedEverywhere: { title: string; body: string; icon: LucideIcon }[] = [
  { title: "AI sourcing", body: "Boards scanned and JD drafted for you", icon: ScanSearch },
  { title: "Screening & ranking", body: "Your criteria, applied to everyone", icon: SlidersHorizontal },
  { title: "AI interviews", body: "Voice, video or text, any hour", icon: Mic },
  { title: "Insights Reports", body: "Transcript, scores, strengths, gaps", icon: FileCheck2 },
  { title: "Human approval gate", body: "Nothing advances without you", icon: Lock },
  { title: "Audit trail", body: "Every score and decision logged", icon: History },
];

export const pricingFaqs: { q: string; a: string }[] = cms.pricing.faqs;
