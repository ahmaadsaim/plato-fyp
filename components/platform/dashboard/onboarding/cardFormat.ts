/** Formatting and checks for the checkout card fields. Card details never leave the browser. */

export type CardBrand = "visa" | "mastercard" | "amex" | "discover" | "unknown";

export function detectBrand(digits: string): CardBrand {
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "mastercard";
  if (/^3[47]/.test(digits)) return "amex";
  if (/^(6011|65|64[4-9])/.test(digits)) return "discover";
  return "unknown";
}

export const BRAND_LABEL: Record<CardBrand, string> = {
  visa: "VISA",
  mastercard: "Mastercard",
  amex: "AMEX",
  discover: "DISCOVER",
  unknown: "",
};

/** Amex is 15 digits grouped 4-6-5; the rest are 16 grouped in fours. */
export function cardLength(brand: CardBrand) {
  return brand === "amex" ? 15 : 16;
}

export function cvcLength(brand: CardBrand) {
  return brand === "amex" ? 4 : 3;
}

export function groupDigits(digits: string, brand: CardBrand) {
  const groups = brand === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  const parts: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join(" ");
}

/** The number as shown on the card: typed digits, then • for the rest, in the brand's groups. */
export function maskedNumber(digits: string, brand: CardBrand) {
  const full = digits.padEnd(cardLength(brand), "•");
  return groupDigits(full, brand);
}

export function formatExpiry(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 1 && Number(digits) > 1) return `0${digits}`;
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function luhnValid(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return digits.length > 0 && sum % 10 === 0;
}

export function expiryError(expiry: string, now = new Date()) {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return "Enter the expiry as MM/YY.";
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return "That month doesn't exist.";
  const endOfMonth = new Date(year, month, 1);
  if (endOfMonth <= now) return "This card has expired.";
  return null;
}
