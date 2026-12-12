import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "./shared";

const QUESTIONS = [
  {
    q: "Do I need a website or a developer to start?",
    a: "No. Plato creates your ordering website when you name your restaurant. You choose a design, add your menu and share the link. Everything is done from the dashboard.",
  },
  {
    q: "How do my customers pay?",
    a: "They can pay cash on delivery, pay by card, or send the order to you over WhatsApp. You choose which options your store offers.",
  },
  {
    q: "Does Plato take a cut of my orders?",
    a: "No. There is no commission on any plan. Customers order directly from you, and the money is yours.",
  },
  {
    q: "How does the menu import work?",
    a: "Upload a photo or PDF of your printed menu. The AI reads each dish, price and category and adds them as products. You can check and edit anything before it goes live.",
  },
  {
    q: "Can I change my design later?",
    a: "Any time. Switch to another of the built-in designs, adjust colours, fonts and photos, or have the AI make a theme from a picture you like. Your menu and orders stay as they are.",
  },
  {
    q: "Can I run more than one restaurant?",
    a: "Yes. One account can hold several stores, each with its own menu, design, orders and web address, and you can switch between them from the top bar.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="py-24 md:py-28 px-5 bg-white border-t border-zinc-200">
      <div className="max-w-6xl mx-auto">
        <SectionHeading eyebrow="Questions" title="Good to know" />

        <dl className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-zinc-200">
          {QUESTIONS.map(({ q, a }, i) => (
            <div key={q} className="flex gap-5 border-b border-zinc-200 py-7">
              <span className="shrink-0 pt-0.5 font-mono text-xs font-semibold text-lime-600">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <dt className="text-[15px] font-semibold text-zinc-900">{q}</dt>
                <dd className="mt-2 text-sm text-zinc-500 leading-relaxed">{a}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
          <p className="text-sm text-zinc-500">Can’t find what you’re looking for? Create a free store and try it yourself.</p>
          <Link href="/signup" className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-lime-700 transition-colors">
            Try it free <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
