import rateLimit from "express-rate-limit";

// A debate makes 5+ Gemini calls, so keep this low.
export const aiLimiter = rateLimit({
    windowMs: 60_000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait a minute and try again." },
});
