import type { ExtractedItem } from "../../types";
import { parseInteger, parseMoney } from "../../utils/numbers";

// What the user is editing: every value is a string until they press Continue.
export type DraftItem = {
  key: string;
  name: string;
  category: string;
  price: string;
  quantity: string;
};

// A checked item, ready for the next step. Price and quantity are real numbers.
export type ReviewedItem = {
  name: string;
  category: string | null;
  price: number;
  quantity: number;
};

let counter = 0;
const nextKey = () => `item-${Date.now()}-${counter++}`;

export const emptyItem = (): DraftItem => ({
  key: nextKey(),
  name: "",
  category: "",
  price: "",
  quantity: "1",
});

export function toDraftItem(item: ExtractedItem): DraftItem {
  return {
    key: nextKey(),
    name: item.name,
    category: item.category ?? "",
    price: item.price == null ? "" : String(item.price),
    quantity: item.quantity == null ? "1" : String(item.quantity),
  };
}

export type ReviewResult = { ok: true; items: ReviewedItem[] } | { ok: false; error: string };

export function toReviewedItems(drafts: DraftItem[]): ReviewResult {
  if (drafts.length === 0) return { ok: false, error: "Add at least one item to continue." };

  const items: ReviewedItem[] = [];
  for (let i = 0; i < drafts.length; i++) {
    const draft = drafts[i];
    const where = `Item ${i + 1}`;

    const name = draft.name.trim();
    if (!name) return { ok: false, error: `${where}: the product name is required.` };

    const price = parseMoney(draft.price);
    if (price === null || price <= 0) {
      return { ok: false, error: `${where}: enter a price greater than 0.` };
    }

    const quantity = parseInteger(draft.quantity);
    if (quantity === null || quantity < 1) {
      return { ok: false, error: `${where}: quantity must be a whole number, 1 or more.` };
    }

    const category = draft.category.trim();
    items.push({ name, category: category === "" ? null : category, price, quantity });
  }
  return { ok: true, items };
}
