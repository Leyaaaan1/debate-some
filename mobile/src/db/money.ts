// SQLite stores money as whole centavos so adding amounts never drifts
// (0.1 + 0.2 problems). The rest of the app works in pesos.
export const toCentavos = (pesos: number): number => Math.round(pesos * 100);
export const fromCentavos = (centavos: number): number => centavos / 100;
