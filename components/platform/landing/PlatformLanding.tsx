"use client";

import React from "react";
import { User as AuthUser } from "@/lib/auth";
import type { ThemeSummary } from "@/lib/theme/types";
import { AuthProvider } from "./AuthContext";
import { Navbar } from "./Navbar";
import { Hero } from "./Hero";
import { StatsBand } from "./StatsBand";
import { HowItWorks } from "./HowItWorks";
import { ThemesShowcase } from "./ThemesShowcase";
import { FeatureGrid } from "./FeatureGrid";
import { AiSection } from "./AiSection";
import { CustomerExperience } from "./CustomerExperience";
import { PricingPlans } from "./PricingPlans";
import { Faq } from "./Faq";
import { FinalCta } from "./FinalCta";
import { Footer } from "./Footer";

interface PlatformLandingProps {
  user: AuthUser | null;
  /** The built-in store designs, for the designs section. */
  themes: ThemeSummary[];
}

export function PlatformLanding({ user, themes }: PlatformLandingProps) {
  const initialUser = user
    ? {
        name: user.name,
        email: user.email,
        provider: user.provider,
      }
    : null;

  return (
    <AuthProvider initialUser={initialUser}>
      <div data-landing className="min-h-screen bg-[#F6F6F7] text-zinc-900 flex flex-col font-sans selection:bg-lime-500 selection:text-black">
        <Navbar />
        <main className="flex-1">
          <Hero />
          <StatsBand />
          <HowItWorks />
          <FeatureGrid />
          <ThemesShowcase themes={themes} />
          <AiSection />
          <CustomerExperience />
          <PricingPlans />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
