import "dotenv/config";
import express from "express";
import cors from "cors";
import { generate, MODELS } from "./gemini";
import { PurchaseSchema } from "./schemas";
import { runDebate } from "./debate";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
    res.json({ ok: true, models: MODELS });
});

app.get("/test-ai", async (_req, res) => {
    try {
        const text = await generate("Reply with one short sentence saying hello.");
        res.json({ reply: text });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: String(err) });
    }
});

app.post("/debate", async (req, res) => {
    const parsed = PurchaseSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: "Some purchase details are missing or invalid." });
    }
    try {
        res.json(await runDebate(parsed.data));
    } catch (err) {
        console.error("Debate failed:", String(err).slice(0, 300));
        res.status(502).json({
            error: "The advisers could not finish. Please try again in a minute.",
        });
    }
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}, models: ${MODELS.join(" > ")}`));