import type { RequestHandler } from "express";
import type { z } from "zod";
import { HttpError } from "../errors.js";

// Validates req.body and replaces it with the cleaned version.
export const validateBody =
    (schema: z.ZodTypeAny): RequestHandler =>
    (req, _res, next) => {
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            const msg = parsed.error.issues
                .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
                .join("; ");
            return next(new HttpError(400, msg));
        }
        req.body = parsed.data;
        next();
    };
