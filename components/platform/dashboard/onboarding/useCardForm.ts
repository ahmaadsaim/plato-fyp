"use client";

import { useState } from "react";
import type { CardFocus, CardStatus } from "./PlatoCard";
import { cvcLength, detectBrand, expiryError } from "./cardFormat";

export type CardErrors = Partial<Record<"number" | "name" | "expiry" | "cvc", string>>;

/**
 * The checkout card's fields, kept by the wizard so the card can show in the side rail while the
 * fields sit in the main panel. Card details stay in this browser tab.
 */
export function useCardForm() {
  const [digits, setDigits] = useState("");
  const [name, setName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [focus, setFocus] = useState<CardFocus>(null);
  const [errors, setErrors] = useState<CardErrors>({});
  const [status, setStatus] = useState<CardStatus>("idle");

  const brand = detectBrand(digits);

  const validate = (): CardErrors => {
    const next: CardErrors = {};
    // The number itself isn't checked for now, only that one was entered.
    if (!digits) next.number = "Enter your card number.";
    if (name.trim().length < 2) next.name = "Enter the name printed on the card.";
    const expiryProblem = expiryError(expiry);
    if (expiryProblem) next.expiry = expiryProblem;
    if (cvc.length !== cvcLength(brand)) next.cvc = `Enter the ${cvcLength(brand)}-digit code.`;
    return next;
  };

  const clearError = (key: keyof CardErrors) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const reset = () => {
    setDigits("");
    setName("");
    setExpiry("");
    setCvc("");
    setFocus(null);
    setErrors({});
    setStatus("idle");
  };

  return {
    digits,
    setDigits,
    name,
    setName,
    expiry,
    setExpiry,
    cvc,
    setCvc,
    focus,
    setFocus,
    errors,
    setErrors,
    status,
    setStatus,
    brand,
    validate,
    clearError,
    reset,
  };
}

export type CardForm = ReturnType<typeof useCardForm>;
