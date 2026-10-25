// Expo inlines EXPO_PUBLIC_* variables at build time, so each one must be read
// by its full name like this (no dynamic lookups).
//
// Set them in a .env file at the project root:
//   EXPO_PUBLIC_API_URL=http://192.168.1.10:3000
//   EXPO_PUBLIC_APP_TOKEN=the same value as APP_TOKEN on the server
export const env = {
  apiUrl: (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  appToken: process.env.EXPO_PUBLIC_APP_TOKEN ?? "",
};
