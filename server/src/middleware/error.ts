import type { ErrorRequestHandler, Request, RequestHandler, Response } from "express";
import { HttpError } from "../errors.js";

// Lets async controllers throw; Express 4 does not catch those by itself.
export const asyncHandler =
    (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
    (req, res, next) => {
        fn(req, res).catch(next);
    };

export const notFound: RequestHandler = (_req, res) => {
    res.status(404).json({ error: "Not found" });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message });
        return;
    }
    if (err?.type === "entity.too.large") {
        res.status(413).json({ error: "That image is too large. Try a smaller screenshot." });
        return;
    }
    if (err instanceof SyntaxError) {
        res.status(400).json({ error: "Request body is not valid JSON." });
        return;
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server." });
};
