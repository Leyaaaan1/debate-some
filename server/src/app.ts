import express from "express";
import cors from "cors";
import { config } from "./config";
import { publicRoutes, apiRoutes } from "./routes";
import { requireAppToken } from "./middleware/Auth";
import { aiLimiter } from "./middleware/rateLimit";
import { notFound, errorHandler } from "./middleware/error";

export const app = express();

// Needed on most hosts (Render, Railway, Fly) so rate limiting sees the real IP.
app.set("trust proxy", 1);
app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : true }));

app.use(publicRoutes);

// Everything below needs the token and is rate limited BEFORE the body is parsed.
app.use(requireAppToken);
app.use(aiLimiter);
app.use("/extract", express.json({ limit: "8mb" })); // screenshots are big
app.use(express.json({ limit: "100kb" }));
app.use(apiRoutes);

app.use(notFound);
app.use(errorHandler);
