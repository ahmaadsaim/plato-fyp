/** Plato's subscription plans, shared by the landing page's pricing and the onboarding wizard. */

export type BillingCycle = "monthly" | "annual";
export type PlanId = "starter" | "growth" | "multi-store";

export interface Plan {
  id: PlanId;
  name: string;
  blurb: string;
  /** Price per month, in US dollars, for each billing cycle. */
  monthly: number;
  annual: number;
  cta: string;
  featured?: boolean;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    blurb: "Everything to open one restaurant online.",
    monthly: 0,
    annual: 0,
    cta: "Start for free",
    features: [
      "1 store with its own web address",
      "All 15 store designs",
      "Online ordering & checkout",
      "Live order board & tracking",
      "Cash on delivery and WhatsApp orders",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    blurb: "For busy kitchens that want the AI doing the busywork.",
    monthly: 29,
    annual: 23,
    cta: "Try Growth free",
    featured: true,
    features: [
      "Everything in Starter",
      "AI menu import from photos",
      "AI assistant for sales and orders",
      "AI themes from a reference picture",
      "Order emails from your own address",
      "Card payments",
    ],
  },
  {
    id: "multi-store",
    name: "Multi-store",
    blurb: "For groups running several brands or branches.",
    monthly: 79,
    annual: 63,
    cta: "Start with Multi-store",
    features: ["Everything in Growth", "Up to 5 stores on one login", "Separate menus, designs and orders", "Shared image library", "Priority support"],
  },
];

export const INCLUDED = ["0% commission", "Your own web address", "Mobile-ready storefront", "Order tracking link", "Image library", "Cancel any time"];

/** Monthly price for the cycle. */
export function planPrice(plan: Plan, cycle: BillingCycle) {
  return cycle === "annual" ? plan.annual : plan.monthly;
}

/** What is charged at checkout: one month, or twelve at the yearly rate. */
export function amountDueToday(plan: Plan, cycle: BillingCycle) {
  return cycle === "annual" ? plan.annual * 12 : plan.monthly;
}
