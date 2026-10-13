import "dotenv/config";

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`;
const res = await fetch(url);
const data = await res.json();

if (!data.models) {
    console.log("Problem:", data);
} else {
    for (const m of data.models) {
        if (m.supportedGenerationMethods?.includes("generateContent")) {
            console.log(m.name.replace("models/", ""));
        }
    }
}