"use client";

import React from "react";
import type { CardBrand } from "./cardFormat";

/** A small card-network badge, the size of the ones on real checkout forms. */
export function BrandLogo({ brand, className = "h-6 w-10" }: { brand: CardBrand; className?: string }) {
  if (brand === "unknown") return null;
  return (
    <svg viewBox="0 0 40 24" className={className} role="img" aria-label={LABEL[brand]}>
      {brand === "visa" && (
        <>
          <rect width="40" height="24" rx="4" fill="#fff" stroke="#e4e4e7" />
          <text x="20" y="16.2" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="11" fontWeight="900" fontStyle="italic" fill="#1434CB" letterSpacing="-0.3">
            VISA
          </text>
        </>
      )}
      {brand === "mastercard" && (
        <>
          <rect width="40" height="24" rx="4" fill="#fff" stroke="#e4e4e7" />
          <circle cx="16" cy="12" r="7" fill="#EB001B" />
          <circle cx="24" cy="12" r="7" fill="#F79E1B" />
          <path d="M20 6.26a7 7 0 0 1 0 11.48 7 7 0 0 1 0-11.48z" fill="#FF5F00" />
        </>
      )}
      {brand === "amex" && (
        <>
          <rect width="40" height="24" rx="4" fill="#1F72CD" />
          <text x="20" y="15.6" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="8.4" fontWeight="900" fill="#fff" letterSpacing="0.2">
            AMEX
          </text>
        </>
      )}
      {brand === "discover" && (
        <>
          <rect width="40" height="24" rx="4" fill="#fff" stroke="#e4e4e7" />
          <text x="4" y="14.6" fontFamily="Arial, Helvetica, sans-serif" fontSize="6.2" fontWeight="800" fill="#231F20">
            DISC
          </text>
          <circle cx="23.6" cy="12.4" r="3.3" fill="#F48120" />
          <text x="27.4" y="14.6" fontFamily="Arial, Helvetica, sans-serif" fontSize="6.2" fontWeight="800" fill="#231F20">
            VER
          </text>
        </>
      )}
    </svg>
  );
}

const LABEL: Record<CardBrand, string> = { visa: "Visa", mastercard: "Mastercard", amex: "American Express", discover: "Discover", unknown: "" };
