
export const env = {
  apiUrl: (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  appToken: process.env.EXPO_PUBLIC_APP_TOKEN ?? "",
};
