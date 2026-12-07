/**
 * Ranked dish search for the dashboard header. Beyond plain text matching it understands
 * food concepts ("drinks" finds a cola), spelling mistakes, price limits ("under 500")
 * and dish states ("deals", "sold out").
 */
import type { MenuItem } from "./types";

/** A general word also finds these more specific ones (never the other way round). */
const CONCEPTS: Record<string, string> = {
  drink: "beverage soda cola coke pepsi juice shake milkshake smoothie coffee latte tea lemonade mocktail water",
  beverage: "drink soda cola coke pepsi juice shake milkshake smoothie coffee latte tea lemonade mocktail water",
  dessert: "sweet cake brownie icecream gelato pudding tiramisu cheesecake cookie donut waffle",
  sweet: "dessert cake brownie icecream gelato pudding tiramisu cheesecake cookie donut waffle",
  spicy: "hot chilli chili jalapeno sriracha peri",
  hot: "spicy chilli chili jalapeno sriracha",
  vegetarian: "veg veggie vegan meatless",
  veg: "vegetarian veggie vegan meatless",
  meat: "beef steak chicken lamb mutton pepperoni sausage bacon",
  seafood: "fish prawn shrimp salmon tuna calamari",
  chicken: "wing nugget",
  cheese: "cheesy mozzarella cheddar parmesan burrata feta",
  coffee: "espresso latte cappuccino mocha",
  starter: "appetizer appetiser side",
  appetizer: "starter appetiser side",
  // Different words for the same thing.
  coke: "cola",
  cola: "coke",
  fry: "chip",
  chip: "fry",
  chilli: "chili",
  chili: "chilli",
  prawn: "shrimp",
  shrimp: "prawn",
};

/**
 * Words for a kind of dish. Their related words count only in a dish's name, category or tags,
 * so "latte mozzarella" in a pizza's description does not make the pizza a drink.
 */
const DISH_KINDS = new Set(["drink", "beverage", "dessert", "sweet", "coffee", "starter", "appetizer"]);

const IGNORED = new Set(["a", "an", "the", "with", "and", "of", "for", "in", "me", "show", "dish", "item", "food"]);

function singular(word: string) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 4 && /(ch|sh|x|ss|o)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function words(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ice[\s-]cream/g, "icecream")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(singular);
}

/** True when `a` becomes `b` with at most `max` typos (insert, delete, replace or swap). */
function withinTypos(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length] <= max;
}

/** How well one typed word matches one word of a dish, from 0 to 1. */
function closeness(term: string, word: string) {
  if (word === term) return 1;
  if (word.startsWith(term)) return 0.85;
  if (term.length >= 3 && word.includes(term)) return 0.6;
  if (term.length >= 4 && withinTypos(term, word, term.length >= 7 ? 2 : 1)) return 0.55;
  return 0;
}

export function finalPrice(item: MenuItem) {
  if (!item.discountType || !item.discountValue) return item.price;
  const off = item.discountType === "percentage" ? (item.price * item.discountValue) / 100 : item.discountValue;
  return Math.max(0, item.price - off);
}

export function searchProducts(items: MenuItem[], query: string, limit = 8): MenuItem[] {
  let text = query.toLowerCase();
  let min = 0;
  let max = Infinity;
  text = text.replace(/(?:under|below|less than|cheaper than|<)\s*(\d+(?:\.\d+)?)/, (_, n) => {
    max = Number(n);
    return " ";
  });
  text = text.replace(/(?:over|above|more than|>)\s*(\d+(?:\.\d+)?)/, (_, n) => {
    min = Number(n);
    return " ";
  });

  const all = words(text);
  const terms = all.filter((term) => !IGNORED.has(term));
  const hasPriceLimit = min > 0 || max < Infinity;
  if (terms.length === 0 && !hasPriceLimit) return [];
  const phrase = all.join(" ");

  const results: { item: MenuItem; score: number }[] = [];
  for (const item of items) {
    const price = finalPrice(item);
    if (price > max || price < min) continue;

    const states = [
      item.discountType ? "discount offer deal sale" : "",
      item.isAvailable === false ? "sold out unavailable" : "available stock",
    ].join(" ");
    const name = words(item.name);
    const description = words(item.description);
    const fields: [string[], number][] = [
      [name, 10],
      [words(item.category), 6],
      [words(`${item.badge ?? ""} ${(item.dietary ?? []).join(" ")} ${states}`), 5],
      [description, 3],
    ];

    let score = 0;
    const matchedAll = terms.every((term) => {
      const related = words(CONCEPTS[term] ?? "");
      let best = 0;
      for (const [fieldWords, weight] of fields) {
        const useRelated = fieldWords !== description || !DISH_KINDS.has(term);
        for (const word of fieldWords) {
          best = Math.max(best, weight * closeness(term, word), useRelated && related.includes(word) ? weight * 0.5 : 0);
        }
      }
      score += best;
      return best > 0;
    });
    if (!matchedAll) continue;

    if (phrase && name.join(" ").includes(phrase)) score += 20;
    results.push({ item, score });
  }

  return results
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit)
    .map((result) => result.item);
}
