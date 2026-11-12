// SAVE AS: src/services/listingParser.ts   (NEW FILE; if you already saved last week's version, REPLACE it)
// Turns raw OCR lines from ONE product screenshot (Shopee / Lazada / TikTok Shop) into an item.
// Pure TypeScript, no AI and no native code. Returns null only when it finds no price or no name.

export type ParsedItem = {
    name: string;
    category: string | null;
    price: number;
    quantity: number;
};
export type ParsedResult = { items: ParsedItem[]; warnings: string[] };

// ₱ is often read as "P" by OCR, so accept both.
const PRICE = /(?:₱|PHP|Php|php|\bP)\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?/g;

// A price on one of these lines is NOT the item price (shipping, vouchers, installments...).
const NOT_ITEM_PRICE =
    /(shipping|delivery|voucher|\boff\b|save|discount|min\.?\s*spend|cashback|coins|\/\s?mo|month|paylater|installment|as low as|interest)/i;

// Lines that can never be the product name.
const NOT_NAME =
    /(shipping|delivery|voucher|rating|review|warranty|return|\bsold\b|add to cart|buy now|chat now|visit shop|flash sale|lazmall|preferred|variation|quantity|\bqty\b|cash on delivery|\bcod\b|spaylater|ships from|sold by|checkout|order summary|subtotal|\btotal\b|\d\s?%|\boff\b)/i;

const QTY_LINE = /^\s*x\s?(\d{1,2})\s*$/i;
const QTY_LABEL = /\b(?:qty|quantity)\W{0,3}(\d{1,2})\b/i;

const num = (int: string, dec?: string) => Number(int.replace(/,/g, "") + (dec ?? ""));

// Simple keyword guess for the category chips in ItemEditor. Unknown = null (the user can pick one).
const CATEGORY_WORDS: [string, RegExp][] = [
    ["Electronics", /(phone|earbuds|earphone|headphone|charger|cable|laptop|keyboard|mouse|speaker|camera|watch|monitor|tablet|powerbank|power bank|bluetooth|usb|led|gaming)/i],
    ["Clothing", /(shirt|t-shirt|dress|pants|shorts|jeans|jacket|hoodie|shoes|sneakers|slippers|bag|cap|socks|skirt|bra|underwear)/i],
    ["Beauty", /(lipstick|serum|cream|lotion|sunscreen|perfume|shampoo|soap|skincare|makeup|cleanser|toner|mascara|foundation)/i],
    ["Groceries", /(coffee|noodles|snack|rice|oil|milk|chocolate|biscuit|candy|sauce|vitamins|supplement|tea|juice)/i],
    ["Home", /(pillow|bed|blanket|curtain|lamp|kitchen|pan|pot|towel|storage|organizer|mop|fan|cooker|container|rack)/i],
];

function guessCategory(name: string): string | null {
    for (const [category, pattern] of CATEGORY_WORDS) if (pattern.test(name)) return category;
    return null;
}

export function parseListing(rawLines: string[]): ParsedResult | null {
    // OCR can return multi-line blocks, so split everything into single lines.
    const lines = rawLines
        .flatMap((l) => String(l).split(/\r?\n/))
        .map((l) => l.trim())
        .filter(Boolean);
    if (lines.length === 0) return null;

    // ----- price (in reading order) -----
    const prices: number[] = [];
    for (const line of lines) {
        if (NOT_ITEM_PRICE.test(line)) continue;
        for (const m of line.matchAll(PRICE)) {
            const value = num(m[1], m[2]);
            if (value >= 1 && value <= 10_000_000) prices.push(value);
        }
    }
    const distinct = [...new Set(prices)];
    if (distinct.length === 0) return null;

    const warnings = ["Read on this phone from your screenshot. Please double-check the name and price."];
    let price: number;
    if (distinct.length === 1) {
        price = distinct[0];
    } else if (distinct.length === 2) {
        price = Math.min(...distinct); // sale price is lower than the crossed-out original
        warnings.push("We found two prices and used the lower one. Please check it.");
    } else {
        price = prices[0]; // probably a cart or a list: use the first price on screen
        warnings.push("We found several prices and used the first one. Please check it.");
    }

    // ----- name: the longest normal text line -----
    const isTextLine = (l: string, strict: boolean) => {
        if (l.match(PRICE)) return false;
        if (strict && NOT_NAME.test(l)) return false;
        const letters = (l.match(/[A-Za-z]/g) ?? []).length;
        return strict ? letters >= 6 && l.split(/\s+/).length >= 2 : letters >= 6;
    };
    let candidates = lines.filter((l) => isTextLine(l, true));
    if (candidates.length === 0) candidates = lines.filter((l) => isTextLine(l, false)); // relaxed retry
    if (candidates.length === 0) return null;
    const name = candidates.reduce((a, b) => (b.length > a.length ? b : a));

    // ----- quantity -----
    let quantity = 1;
    for (const l of lines) {
        const m = l.match(QTY_LINE) ?? l.match(QTY_LABEL);
        if (m) {
            quantity = Math.max(1, Number(m[1]));
            break;
        }
    }

    return { items: [{ name, category: guessCategory(name), price, quantity }], warnings };
}