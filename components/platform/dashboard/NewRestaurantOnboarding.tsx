"use client";

import React, { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  CornerDownLeft,
  Clock,
  Globe,
  ImagePlus,
  Lock,
  MapPin,
  Paintbrush,
  Palette,
  Phone,
  Receipt,
  Sparkles,
  Store,
  Utensils,
  X,
} from "lucide-react";
import type { Tenant } from "@/lib/tenant";
import { createTenantAction, saveTenantCustomizationAction } from "@/app/actions/tenant";
import type { ThemeSummary } from "@/lib/theme/types";
import { PLANS, amountDueToday, planPrice, type BillingCycle, type PlanId } from "@/lib/plans";
import { DARK_SURFACE } from "@/components/ui/DarkBackdrop";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";
import { usePageSettled } from "@/lib/usePageSettled";
import { pickableThemes } from "./ThemePicker";
import { ThemeThumbnail } from "./ThemeThumbnail";
import { Field } from "./onboarding/Field";
import { PlanSelect } from "./onboarding/PlanSelect";
import { CheckoutStep, CHECKOUT_FORM_ID, type PaymentReceipt } from "./onboarding/CheckoutStep";
import { PlatoCard } from "./onboarding/PlatoCard";
import { StorePreview } from "./onboarding/StorePreview";
import { useCardForm } from "./onboarding/useCardForm";
import { BRAND_LABEL } from "./onboarding/cardFormat";

interface NewRestaurantOnboardingProps {
  themes: ThemeSummary[];
  onTenantCreated: (tenant: Tenant) => void;
  onNavigateToTab: (tenant: Tenant, tab: "restaurant-menu" | "restaurant-theme" | "restaurant-details") => void;
  platformDomain: string;
  platformProtocol: string;
  existingTenantsCount: number;
  /** Leaves the wizard. Left out for a first-time owner, who has no dashboard to go back to yet. */
  onClose?: () => void;
  /** Leaves the wizard once the store is live, opening the dashboard on the new store. */
  onFinish?: (tenant: Tenant) => void;
}

type Step = 1 | 2 | 3 | 4 | 5 | 6;

const STEPS: { id: Step; label: string; hint: string }[] = [
  { id: 1, label: "Name", hint: "Your restaurant and web address" },
  { id: 2, label: "Design", hint: "A look for your storefront" },
  { id: 3, label: "Details", hint: "Hours, address and phone" },
  { id: 4, label: "Plan", hint: "Pick how you grow" },
  { id: 5, label: "Checkout", hint: "Pay securely" },
  { id: 6, label: "Launch", hint: "Go live" },
];

const HEADINGS: Record<Step, { title: string; text: string }> = {
  1: { title: "What's your restaurant called?", text: "This becomes your store's name and its own web address. You can change it later." },
  2: { title: "Choose a design", text: "Every design works on phones and computers. Try a few and watch the preview." },
  3: { title: "How do guests find you?", text: "Shown on your storefront. All optional, and easy to change later." },
  4: { title: "Pick your plan", text: "No commission on any plan. Start free, or switch on the AI tools." },
  5: { title: "Checkout", text: "One payment and your store goes live on its own web address." },
  6: { title: "", text: "" },
};

const CURRENCIES = [
  { value: "$ USD", symbol: "$", code: "USD" },
  { value: "Rs. PKR", symbol: "Rs", code: "PKR" },
  { value: "€ EUR", symbol: "€", code: "EUR" },
  { value: "£ GBP", symbol: "£", code: "GBP" },
  { value: "AED", symbol: "د.إ", code: "AED" },
];

const STEP_FORM_ID = "plato-onboarding-step";
const EASE = [0.22, 1, 0.36, 1] as const;
/** How long the launch screen shows before the dashboard opens on its own. */
const REDIRECT_SECONDS = 6;

// Only opacity and movement: a blur would have to be redrawn on every frame.
const stepVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, y: dir * 24 }),
  center: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, staggerChildren: 0.06, delayChildren: 0.04 } },
  exit: (dir: number) => ({ opacity: 0, y: dir * -16, transition: { duration: 0.2, ease: "easeIn" } }),
};

const itemVariants: Variants = {
  enter: { opacity: 0, y: 16 },
  center: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 1 },
};

function Item({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}

export function NewRestaurantOnboarding({
  onTenantCreated,
  onNavigateToTab,
  platformDomain,
  platformProtocol,
  existingTenantsCount,
  themes,
  onClose,
  onFinish,
}: NewRestaurantOnboardingProps) {
  const reduceMotion = useReducedMotion();
  // On a freshly loaded page, the entrance waits until the page has finished its loading work.
  const settled = usePageSettled();
  const [step, setStep] = useState<Step>(1);
  const [dir, setDir] = useState(1);

  const [restaurantName, setRestaurantName] = useState("");
  const [selectedThemeId, setSelectedThemeId] = useState("crunch-counter");
  const [currency, setCurrency] = useState("$ USD");
  const [logo, setLogo] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [hours, setHours] = useState("");

  const [planId, setPlanId] = useState<PlanId>("growth");
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const card = useCardForm();

  const [createdTenant, setCreatedTenant] = useState<Tenant | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  const offered = pickableThemes(themes);
  const theme = themes.find((t) => t.id === selectedThemeId) ?? offered[0];
  const plan = PLANS.find((p) => p.id === planId) ?? PLANS[0];
  const isFree = planPrice(plan, cycle) === 0;
  const slug = restaurantName ? restaurantName.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "my-restaurant" : "my-restaurant";
  const storeUrl = createdTenant ? `${platformProtocol}://${createdTenant.slug}.${platformDomain}` : "";

  // The wizard covers the page: stop the dashboard scrolling behind it, and let Escape leave.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const goTo = (next: Step) => {
    setError(null);
    setDir(next > step ? 1 : -1);
    setStep(next);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError("Logo file size must be less than 3MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => setLogo(event.target?.result as string);
    reader.readAsDataURL(file);
  };

  const createStore = (paid: PaymentReceipt | null) => {
    setError(null);
    const formData = new FormData();
    formData.append("name", restaurantName);
    formData.append("themeId", selectedThemeId);

    startTransition(async () => {
      const result = await createTenantAction(null, formData);
      if (result.error || !result.tenant) {
        card.setStatus("idle");
        setError(result.error ?? "Failed to create restaurant. Please try again.");
        return;
      }

      const newT: Tenant = {
        id: result.tenant.id,
        user_id: "",
        name: result.tenant.name,
        slug: result.tenant.slug,
        theme_id: selectedThemeId,
        theme_source: "LOCAL",
        created_at: new Date().toISOString(),
      };

      await saveTenantCustomizationAction(newT.slug, { name: newT.name, logo: logo || undefined, currency, cuisine, phone, address, hours });

      onTenantCreated(newT);
      setCreatedTenant(newT);
      setReceipt(paid);
      setDir(1);
      setStep(6);
    });
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!restaurantName.trim()) return setError("Please enter a restaurant name.");
      return goTo(2);
    }
    if (step === 2) return goTo(3);
    if (step === 3) return goTo(4);
    if (step === 4) return isFree ? createStore(null) : goTo(5);
  };

  const handleResetForNew = () => {
    setRestaurantName("");
    setLogo("");
    setCuisine("");
    setPhone("");
    setAddress("");
    setHours("");
    setCurrency("$ USD");
    setReceipt(null);
    setCreatedTenant(null);
    card.reset();
    setError(null);
    setDir(-1);
    setStep(1);
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(storeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the address is on screen to copy by hand.
    }
  };

  const finish = () => {
    if (createdTenant && onFinish) onFinish(createdTenant);
    else onClose?.();
  };
  const exit = step === 6 ? finish : onClose;

  // Once the store is live, the dashboard opens on its own after a short moment to enjoy it.
  const [autoRedirect, setAutoRedirect] = useState(true);
  const [redirectIn, setRedirectIn] = useState(REDIRECT_SECONDS);
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });
  const counting = step === 6 && !!createdTenant && autoRedirect;
  useEffect(() => {
    if (!counting) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const left = REDIRECT_SECONDS - Math.floor((Date.now() - started) / 1000);
      if (left <= 0) {
        window.clearInterval(timer);
        finishRef.current();
      } else {
        setRedirectIn(left);
      }
    }, 250);
    return () => {
      window.clearInterval(timer);
      // Ready to start from the top next time.
      setRedirectIn(REDIRECT_SECONDS);
    };
  }, [counting]);

  const heading = HEADINGS[step];
  const busy = isPending || card.status !== "idle";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && exit && !busy) exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const visibleStep = step === 6 ? 6 : step;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Set up a new restaurant"
      data-waiting={settled ? undefined : ""}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: settled ? 1 : 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[60] flex bg-white text-zinc-900 selection:bg-lime-400 selection:text-black"
    >
      {/* ───────────── Side rail ───────────── */}
      <motion.aside
        initial={reduceMotion ? false : { x: -40, opacity: 0 }}
        animate={settled ? { x: 0, opacity: 1 } : { x: -40, opacity: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className={`relative isolate hidden lg:flex w-[25rem] xl:w-[36rem] 2xl:w-[42rem] shrink-0 flex-col overflow-hidden text-white ${DARK_SURFACE}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_90%_70%_at_50%_70%,#000_10%,transparent_85%)]"
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-24 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-lime-400/20 blur-3xl"
          animate={reduceMotion ? undefined : { scale: [1, 1.15, 1], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />

        <div className="px-9 pt-8">
          <PlatoWordmark className="h-10 w-auto text-lime-400" />
          <p className="mt-2 text-xs font-medium text-zinc-500">{existingTenantsCount === 0 ? "Welcome. Let's open your first store." : "Adding another store"}</p>
        </div>

        {/* Steps over the preview; side by side when the rail is wide enough */}
        <div className="flex min-h-0 flex-1 flex-col xl:flex-row xl:items-stretch">
        <RailSteps step={visibleStep} isFree={isFree} canJump={step < 6 && !busy} onJump={(s) => goTo(s)} />

        <div className="relative flex min-h-0 flex-1 items-center justify-center px-8 pb-6 xl:pl-2 xl:pr-8 xl:pt-4">
          <AnimatePresence mode="wait" initial={false}>
            {step === 5 ? (
              <motion.div
                key="card"
                className="w-full"
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.95 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <PlatoCard digits={card.digits} name={card.name} expiry={card.expiry} cvc={card.cvc} brand={card.brand} focus={card.focus} status={card.status} />
                <p className="mt-2 text-center text-[11px] text-zinc-500">Move your pointer over the card</p>
              </motion.div>
            ) : (
              <motion.div
                key="phone"
                className="absolute inset-0 px-6 pb-6 pt-2"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <FitToHeight>
                <StorePreview theme={theme} name={restaurantName} logo={logo} live={step === 6} />
                </FitToHeight>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </div>
      </motion.aside>

      {/* ───────────── Main panel ───────────── */}
      <section className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-zinc-100 px-5 sm:px-10">
          <div className="flex items-center gap-3">
            <PlatoWordmark className="h-7 w-auto text-zinc-900 lg:hidden" />
            <span className="hidden font-mono text-xs font-semibold text-zinc-400 lg:inline">
              STEP <span className="text-zinc-900">{String(visibleStep).padStart(2, "0")}</span> / {String(STEPS.length).padStart(2, "0")}
            </span>
          </div>
          {exit && (
            <button
              type="button"
              onClick={exit}
              disabled={busy}
              className="group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer disabled:opacity-40"
            >
              {step === 6 ? "Go to dashboard" : "Exit setup"}
              {step === 6 ? (
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              ) : (
                <X className="h-4 w-4 transition-transform group-hover:rotate-90" />
              )}
            </button>
          )}
        </header>

        {/* Phone-size progress */}
        <div className="lg:hidden flex gap-1 px-5 pt-3">
          {STEPS.map((s) => (
            <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-zinc-100">
              <motion.span
                className="block h-full origin-left rounded-full bg-lime-500"
                initial={false}
                animate={{ scaleX: visibleStep >= s.id ? 1 : 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            </span>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className={`mx-auto w-full px-5 sm:px-10 py-10 lg:py-14 ${step === 6 ? "max-w-3xl" : "max-w-2xl"}`}>
            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: "auto", marginBottom: 24 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="overflow-hidden"
                >
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                    <X className="mt-0.5 h-4 w-4 shrink-0" />
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div key={step} custom={dir} variants={stepVariants} initial={reduceMotion ? false : "enter"} animate={settled || reduceMotion ? "center" : "enter"} exit="exit">
                {step < 6 && (
                  <Item className="mb-9">
                    <p className="font-mono text-xs font-semibold tracking-[0.2em] text-lime-600">
                      {String(step).padStart(2, "0")} — {STEPS[step - 1].label.toUpperCase()}
                    </p>
                    <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-zinc-900">{heading.title}</h1>
                    <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-zinc-500">{heading.text}</p>
                  </Item>
                )}

                {step === 5 ? (
                  <Item>
                    <CheckoutStep form={card} plan={plan} cycle={cycle} storeName={restaurantName} onChangePlan={() => goTo(4)} onPay={(paid) => createStore(paid)} />
                  </Item>
                ) : step === 6 && createdTenant ? (
                  <LaunchScreen
                    tenant={createdTenant}
                    storeUrl={storeUrl}
                    domain={platformDomain}
                    planName={plan.name}
                    billing={isFree ? "Free forever" : cycle === "annual" ? "Yearly" : "Monthly"}
                    receipt={receipt}
                    currency={currency}
                    copied={copied}
                    onCopy={copyUrl}
                    onNavigate={(tab) => onNavigateToTab(createdTenant, tab)}
                  />
                ) : (
                  <form id={STEP_FORM_ID} onSubmit={handleNext} noValidate>
                    {step === 1 && (
                      <div className="space-y-7">
                        <Item>
                          <Field
                            id="onb-name"
                            label="Restaurant name"
                            icon={<Store className="h-4 w-4" />}
                            autoFocus
                            value={restaurantName}
                            onChange={(e) => {
                              setRestaurantName(e.target.value);
                              if (error) setError(null);
                            }}
                            placeholder="e.g. Hearth & Stone Pizzeria"
                            className="!py-4 !text-lg !rounded-2xl"
                          />
                        </Item>

                        <Item>
                          <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-3.5 ring-1 ring-zinc-200">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-lime-400">
                              <Globe className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Your web address</p>
                              <p className="truncate font-mono text-sm">
                                <span className="text-zinc-400">{platformProtocol}://</span>
                                <motion.span key={slug} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className="font-semibold text-lime-700">
                                  {slug}
                                </motion.span>
                                <span className="text-zinc-500">.{platformDomain}</span>
                              </p>
                            </div>
                          </div>
                        </Item>

                        <Item>
                          <p className="mb-2.5 text-sm font-semibold text-zinc-800">Currency</p>
                          <div role="radiogroup" aria-label="Currency" className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {CURRENCIES.map((c) => {
                              const active = c.value === currency;
                              return (
                                <button
                                  key={c.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setCurrency(c.value)}
                                  className={`relative rounded-2xl px-3 py-3 text-left transition-colors cursor-pointer ${active ? "text-white" : "bg-white ring-1 ring-zinc-200 hover:ring-zinc-300"}`}
                                >
                                  {active && <motion.span layoutId="currency-pill" transition={{ type: "spring", stiffness: 400, damping: 32 }} className="absolute inset-0 rounded-2xl bg-zinc-900" />}
                                  <span className={`relative block text-lg font-semibold ${active ? "text-lime-400" : "text-zinc-900"}`}>{c.symbol}</span>
                                  <span className={`relative block text-[11px] font-semibold ${active ? "text-zinc-400" : "text-zinc-500"}`}>{c.code}</span>
                                </button>
                              );
                            })}
                          </div>
                        </Item>
                      </div>
                    )}

                    {step === 2 && (
                      <div className="space-y-8">
                        <Item>
                          <div role="radiogroup" aria-label="Store design" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {offered.map((t, i) => {
                              const active = t.id === selectedThemeId;
                              return (
                                <motion.button
                                  key={t.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  data-texture-disabled
                                  title={t.description}
                                  onClick={() => setSelectedThemeId(t.id)}
                                  initial={{ opacity: 0, y: 12 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: Math.min(i * 0.04, 0.4), duration: 0.35, ease: EASE }}
                                  className="group/theme relative rounded-2xl bg-white p-2 text-left ring-1 ring-zinc-200 hover:ring-zinc-300 cursor-pointer"
                                >
                                  {/* Each tile has its own ring that fades in, so nothing slides across the grid. */}
                                  <span
                                    className={`pointer-events-none absolute -inset-[3px] rounded-[1.15rem] ring-[3px] ring-lime-500 transition-[opacity,transform] duration-300 ease-out ${
                                      active ? "scale-100 opacity-100" : "scale-[0.98] opacity-0"
                                    }`}
                                  />
                                  <span className="block overflow-hidden rounded-xl ring-1 ring-black/5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/theme:-translate-y-0.5">
                                    <ThemeThumbnail theme={t} />
                                  </span>
                                  {/* The tick keeps its space when hidden, so the tile never changes height. */}
                                  <span className="mt-2 flex h-5 items-center justify-between gap-1 px-1">
                                    <span className="truncate text-[13px] font-semibold text-zinc-900">{t.name}</span>
                                    <span
                                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-500 text-white transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                                        active ? "scale-100 opacity-100" : "scale-50 opacity-0"
                                      }`}
                                    >
                                      <Check className="h-3 w-3" strokeWidth={3.5} />
                                    </span>
                                  </span>
                                  {t.bestFor && <span className="block truncate px-1 text-[11px] text-zinc-400">{t.bestFor}</span>}
                                </motion.button>
                              );
                            })}
                          </div>
                          <p className="mt-3 flex items-center gap-2 rounded-xl bg-lime-50 px-3 py-2 text-xs text-lime-900 ring-1 ring-lime-200">
                            <Paintbrush className="h-3.5 w-3.5 shrink-0 text-lime-600" />
                            You can edit your theme, colours and text any time after setup, in Theme &amp; Design.
                          </p>
                        </Item>

                        <Item>
                          <p className="mb-2.5 flex items-center justify-between text-sm font-semibold text-zinc-800">
                            <span>
                              Logo <span className="font-normal text-zinc-400">(optional)</span>
                            </span>
                            <span className="text-[11px] font-medium text-zinc-400">PNG, JPG, SVG · up to 3MB</span>
                          </p>
                          <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-zinc-200 p-4 transition-colors hover:border-lime-500 hover:bg-lime-50/50">
                            <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-zinc-100">
                              <AnimatePresence mode="wait" initial={false}>
                                {logo ? (
                                  <motion.img key="logo" src={logo} alt="Logo preview" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} className="h-full w-full bg-white object-contain p-1.5" />
                                ) : (
                                  <motion.span key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                    <ImagePlus className="h-6 w-6 text-zinc-400 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-lime-600" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-zinc-900">{logo ? "Looking good. Click to replace." : "Upload your logo"}</span>
                              <span className="block text-xs text-zinc-500">No logo yet? The preview shows the Plato logo until you add yours.</span>
                            </span>
                            <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} className="hidden" />
                            {logo && (
                              <button
                                type="button"
                                aria-label="Remove logo"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setLogo("");
                                }}
                                className="rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </label>
                        </Item>
                      </div>
                    )}

                    {step === 3 && (
                      <div className="space-y-5">
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                          <Item>
                            <Field id="onb-cuisine" label="Cuisine" icon={<Utensils className="h-4 w-4" />} autoFocus value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="e.g. Artisanal Pizza" />
                          </Item>
                          <Item>
                            <Field id="onb-phone" label="Phone / WhatsApp" icon={<Phone className="h-4 w-4" />} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+92 300 1234567" />
                          </Item>
                          <Item>
                            <Field id="onb-hours" label="Opening hours" icon={<Clock className="h-4 w-4" />} value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Mon – Sun, 11 AM – 10 PM" />
                          </Item>
                          <Item>
                            <Field id="onb-address" label="Address" icon={<MapPin className="h-4 w-4" />} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="104 Culinary Blvd" />
                          </Item>
                        </div>
                        <Item>
                          <p className="flex items-start gap-2 text-xs text-zinc-500">
                            <Sparkles className="h-4 w-4 shrink-0 text-lime-600" />
                            Your cuisine also becomes the line under your store&apos;s name until you write your own.
                          </p>
                        </Item>
                      </div>
                    )}

                    {step === 4 && (
                      <Item>
                        <PlanSelect planId={planId} cycle={cycle} onPlanChange={setPlanId} onCycleChange={setCycle} />
                      </Item>
                    )}
                  </form>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* After launch: finish, or start another store */}
        {step === 6 && createdTenant && (
          <motion.footer
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6, ease: EASE }}
            className="shrink-0 border-t border-zinc-100 bg-white/90 backdrop-blur"
          >
            <div className="mx-auto flex max-w-3xl flex-col-reverse items-stretch gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-10">
              <button
                type="button"
                onClick={() => {
                  // The next store's launch counts down again.
                  setAutoRedirect(true);
                  handleResetForNew();
                }}
                className="rounded-full px-4 py-3 text-sm font-semibold text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
              >
                + Set up another restaurant
              </button>
              <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                <button
                  type="button"
                  autoFocus
                  onClick={finish}
                  className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-zinc-900 px-7 py-3.5 text-sm font-semibold text-lime-400 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-all hover:bg-zinc-800 active:scale-[0.98] cursor-pointer"
                >
                  {/* Fills up while the countdown runs */}
                  {counting && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-lime-400/15"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: REDIRECT_SECONDS, ease: "linear" }}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 -left-1/2 w-1/2 animate-[plato-sheen_2.8s_ease-in-out_infinite] bg-[linear-gradient(100deg,transparent,rgba(217,249,157,0.25),transparent)]"
                  />
                  <Check className="relative h-4 w-4" strokeWidth={3} />
                  <span className="relative">Finish &amp; go to dashboard</span>
                  <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <AnimatePresence initial={false}>
                  {counting && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-center text-xs text-zinc-500 sm:text-right"
                      aria-live="polite"
                    >
                      Opening your dashboard in <span className="font-semibold tabular-nums text-zinc-900">{redirectIn}s</span> ·{" "}
                      <button type="button" onClick={() => setAutoRedirect(false)} className="font-semibold text-zinc-900 underline-offset-2 hover:underline cursor-pointer">
                        Stay here
                      </button>
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.footer>
        )}

        {/* Footer actions, always in reach */}
        {step < 6 && (
          <footer className="shrink-0 border-t border-zinc-100 bg-white/90 backdrop-blur">
            <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-4 sm:px-10">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => goTo((step - 1) as Step)}
                  disabled={busy}
                  className="group inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-sm font-semibold text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Back
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-4">
                {step < 5 && (
                  <span className="hidden items-center gap-1.5 text-xs text-zinc-400 sm:flex">
                    press <kbd className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 font-sans font-semibold text-zinc-600"><CornerDownLeft className="h-3 w-3" /> Enter</kbd>
                  </span>
                )}
                <button
                  type="submit"
                  form={step === 5 ? CHECKOUT_FORM_ID : STEP_FORM_ID}
                  disabled={busy || (step === 1 && !restaurantName.trim())}
                  className="group relative inline-flex min-w-[11rem] items-center justify-center gap-2 overflow-hidden rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-lime-400 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-all hover:bg-zinc-800 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={primaryKey(step, isFree, card.status, isPending)}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.18 }}
                      className="inline-flex items-center gap-2"
                    >
                      <PrimaryLabel step={step} isFree={isFree} status={card.status} isPending={isPending} due={amountDueToday(plan, cycle)} />
                    </motion.span>
                  </AnimatePresence>
                </button>
              </div>
            </div>
          </footer>
        )}
      </section>
    </motion.div>
  );
}

/** Shrinks its child to fit the space it has, never past its own size, and centres it. */
function FitToHeight({ children }: { children: React.ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!box || !inner) return;
    const fit = () => {
      // offsetHeight ignores the transform, so this is always the child's own size.
      const next = Math.min(1, box.clientHeight / inner.offsetHeight, box.clientWidth / inner.offsetWidth);
      setScale(Number.isFinite(next) && next > 0 ? next : 1);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={innerRef} style={{ transform: `scale(${scale})` }} className="shrink-0 origin-center transition-transform duration-300">
        {children}
      </div>
    </div>
  );
}

function primaryKey(step: Step, isFree: boolean, status: string, isPending: boolean) {
  if (isPending) return "pending";
  if (step === 5) return status;
  return `${step}-${isFree}`;
}

function PrimaryLabel({ step, isFree, status, isPending, due }: { step: Step; isFree: boolean; status: string; isPending: boolean; due: number }) {
  const arrow = <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />;
  if (isPending || status === "processing") {
    return (
      <>
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-lime-400/30 border-t-lime-400" />
        {isPending ? "Launching your store…" : "Processing payment…"}
      </>
    );
  }
  if (status === "approved")
    return (
      <>
        <Check className="h-4 w-4" strokeWidth={3} /> Payment approved
      </>
    );
  if (step === 5)
    return (
      <>
        <Lock className="h-4 w-4" /> Pay ${due}.00 &amp; launch
      </>
    );
  if (step === 4) return <>{isFree ? "Launch free store" : "Continue to checkout"} {arrow}</>;
  if (step === 3) return <>Choose a plan {arrow}</>;
  return <>Continue {arrow}</>;
}

/** The rail's vertical list of steps; finished ones can be clicked to go back. */
function RailSteps({ step, isFree, canJump, onJump }: { step: Step; isFree: boolean; canJump: boolean; onJump: (s: Step) => void }) {
  return (
    <ol className="mt-8 shrink-0 space-y-0.5 px-7 xl:mt-0 xl:w-56 xl:self-center xl:pr-0" aria-label="Setup progress">
      {STEPS.map((s, i) => {
        const done = step > s.id;
        const current = step === s.id;
        const skipped = s.id === 5 && isFree && step !== 5;
        const clickable = canJump && done && !(s.id === 5 && isFree);
        return (
          <li key={s.id} className="relative">
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="absolute left-[1.5rem] top-[calc(50%+0.95rem)] h-[calc(100%-1.9rem)] w-px bg-white/10">
                <motion.span
                  className="block h-full w-full origin-top bg-lime-400"
                  initial={false}
                  animate={{ scaleY: done ? 1 : 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                />
              </span>
            )}
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onJump(s.id)}
              aria-current={current ? "step" : undefined}
              className={`relative flex w-full items-center gap-3.5 rounded-xl px-2 py-1.5 text-left transition-colors ${clickable ? "cursor-pointer hover:bg-white/5" : "cursor-default"}`}
            >
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center">
                {current && (
                  <motion.span
                    layoutId="rail-current"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-lime-400/15 ring-1 ring-lime-400"
                  />
                )}
                <span
                  className={`relative flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors duration-300 ${
                    done && !skipped ? "bg-lime-400 text-zinc-900" : current ? "bg-lime-400 text-zinc-900" : "bg-white/5 text-zinc-500 ring-1 ring-white/10"
                  }`}
                >
                  {done && !skipped ? <Check className="h-3.5 w-3.5" strokeWidth={3.5} /> : skipped ? "–" : s.id}
                </span>
              </span>
              <span className="min-w-0">
                <span className={`block text-sm font-semibold transition-colors duration-300 ${current ? "text-white" : done ? "text-zinc-300" : "text-zinc-500"}`}>{s.label}</span>
                <AnimatePresence initial={false}>
                  {(current || skipped) && (
                    <motion.span
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="block overflow-hidden truncate text-xs text-zinc-500"
                    >
                      {skipped ? "Not needed on a free plan" : s.hint}
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function LaunchScreen({
  tenant,
  storeUrl,
  domain,
  planName,
  billing,
  receipt,
  currency,
  copied,
  onCopy,
  onNavigate,
}: {
  tenant: Tenant;
  storeUrl: string;
  domain: string;
  planName: string;
  billing: string;
  receipt: PaymentReceipt | null;
  currency: string;
  copied: boolean;
  onCopy: () => void;
  onNavigate: (tab: "restaurant-menu" | "restaurant-theme" | "restaurant-details") => void;
}) {
  const next = [
    { icon: Utensils, title: "Add your dishes", text: "Type them in or import a photo of your menu.", action: () => onNavigate("restaurant-menu") },
    { icon: Palette, title: "Make the design yours", text: "Colours, pictures and wording.", action: () => onNavigate("restaurant-theme") },
    { icon: Store, title: "Check store details", text: "Delivery fee, hours and contact.", action: () => onNavigate("restaurant-details") },
  ];

  return (
    <div className="space-y-9">
      <Item className="text-center">
        <SuccessBadge />
        <h1 className="mt-7 text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-zinc-900">{tenant.name} is live</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-zinc-500">Your store is online and ready for its first order. Share the link anywhere.</p>

        <div className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-full bg-zinc-50 p-1.5 pl-4 ring-1 ring-zinc-200">
          <Globe className="h-4 w-4 shrink-0 text-lime-600" />
          <span className="min-w-0 flex-1 truncate text-left font-mono text-sm text-zinc-700">
            {tenant.slug}.{domain}
          </span>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 ring-1 ring-zinc-200 transition hover:ring-zinc-300 cursor-pointer"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={copied ? "y" : "n"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="inline-flex items-center gap-1.5">
                {copied ? <Check className="h-3.5 w-3.5 text-lime-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </motion.span>
            </AnimatePresence>
          </button>
          <a
            href={storeUrl}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-1 rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-lime-400 transition hover:bg-zinc-800"
          >
            Open <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>
      </Item>

      <Item>
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">What to do next</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {next.map(({ icon: Icon, title, text, action }) => (
            <motion.button
              key={title}
              type="button"
              onClick={action}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              className="group rounded-2xl bg-white p-4 text-left ring-1 ring-zinc-200 transition-shadow hover:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.3)] hover:ring-zinc-300 cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-lime-400 transition-transform group-hover:-rotate-6">
                <Icon className="h-4 w-4" />
              </span>
              <span className="mt-3 flex items-center justify-between text-sm font-semibold text-zinc-900">
                {title}
                <ArrowRight className="h-4 w-4 text-zinc-300 transition-all group-hover:translate-x-0.5 group-hover:text-zinc-900" />
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-500">{text}</span>
            </motion.button>
          ))}
        </div>
      </Item>

      <Item>
        <div className="flex flex-col gap-4 rounded-2xl bg-zinc-50 p-5 ring-1 ring-zinc-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white ring-1 ring-zinc-200">
              <Receipt className="h-4 w-4 text-zinc-500" />
            </span>
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Plato <span className="text-lime-700">{planName}</span> · {billing}
              </p>
              <p className="text-xs text-zinc-500">
                {receipt ? `Paid $${receipt.amount}.00 with ${BRAND_LABEL[receipt.brand] || "card"} •••• ${receipt.last4}` : "No card needed"} · {currency} · 0% commission
              </p>
            </div>
          </div>
        </div>
      </Item>
    </div>
  );
}

/** A lime tile whose tick draws itself, with sparks flying out. */
function SuccessBadge() {
  const sparks = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  return (
    <div className="relative mx-auto h-20 w-20">
      {sparks.map((angle, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className={`absolute left-1/2 top-1/2 -ml-1 -mt-1 h-2 w-2 rounded-full ${i % 3 === 0 ? "bg-zinc-900" : "bg-lime-400"}`}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: Math.cos(angle) * 64, y: Math.sin(angle) * 64, opacity: [0, 1, 0], scale: [0.4, 1, 0.5] }}
          transition={{ duration: 1, delay: 0.35, ease: "easeOut" }}
        />
      ))}
      <motion.div
        className="relative flex h-20 w-20 items-center justify-center rounded-[1.6rem] bg-lime-400 text-zinc-900 shadow-[0_20px_40px_-12px_rgba(163,230,53,0.9)]"
        initial={{ scale: 0, rotate: -25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 240, damping: 14 }}
      >
        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.25, ease: "easeOut" }} />
        </svg>
      </motion.div>
    </div>
  );
}
