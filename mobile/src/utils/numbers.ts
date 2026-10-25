// Turns what the user typed ("₱1,250.50") into a number, or null if it is not one.
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[₱,\s]/g, "");
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

// Whole numbers only: "3" works, "3.5" and "abc" return null.
export function parseInteger(text: string): number | null {
  const cleaned = text.trim();
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

// 1250 -> "₱1,250", 1250.5 -> "₱1,250.50", -300 -> "-₱300"
export function formatPeso(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const [whole, fraction] = Math.abs(amount).toFixed(2).split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}₱${withCommas}${fraction === "00" ? "" : `.${fraction}`}`;
}
