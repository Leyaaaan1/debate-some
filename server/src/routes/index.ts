import { Router } from "express";
import { debateRoutes } from "./debate.routes.js";
import { extractRoutes } from "./extract.routes.js";

// No token needed: the app uses this to show "Server connected".

export const publicRoutes = Router();
publicRoutes.get("/health", (_req, res) => {
    res.json({ ok: true });
});

// Protected by app.ts (token + rate limit).
export const apiRoutes = Router();
apiRoutes.use("/debate", debateRoutes);
apiRoutes.use("/extract", extractRoutes);