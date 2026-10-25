export type ExtractedItem = {
  name: string;
  category: string | null;
  price: number | null;
  quantity: number | null;
  notes: string | null;
};

export type ExtractResult = { items: ExtractedItem[]; warnings: string[] };
