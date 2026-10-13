const url = process.env.EXPO_PUBLIC_API_URL;

if (!url) {
    throw new Error("EXPO_PUBLIC_API_URL is not set. Check mobile/.env");
}

export const API_URL = url;