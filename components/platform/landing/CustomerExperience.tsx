import React from "react";
import { Check } from "lucide-react";
import { fontVariables } from "@/storefront/designs/fonts";
import { SectionHeading } from "./shared";
import { PhoneShowcase } from "./PhoneShowcase";

const PROMISES = ["Your own web address", "Made for phones", "No app to download", "0% commission"];

/**
 * The ordering site on three phones, in whichever of the store designs the visitor picks here or in the
 * "Store designs" slider. The storefront fonts are loaded for this section so the designs use their own type.
 */
export function CustomerExperience() {
  return (
    <section id="storefront" className={`${fontVariables} scroll-mt-20 py-24 md:py-28`}>
      <div className="max-w-6xl mx-auto px-5">
        <SectionHeading
          eyebrow="For your customers"
          title="An ordering site your guests will actually enjoy"
          text="No marketplace, no commission, no app download. Customers order straight from you, on a site in your colours."
        />
      </div>

      <PhoneShowcase />

      <ul className="max-w-6xl mx-auto px-5 mt-12 flex flex-wrap justify-center gap-2.5">
        {PROMISES.map((item) => (
          <li key={item} className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700">
            <Check className="h-4 w-4 text-lime-600" strokeWidth={2.5} />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
