import { timingSafeEqual } from "node:crypto";
import { config } from "../config.js";
import { HttpError } from "../errors.js";
// A shared secret in the app only stops casual abuse; anyone can extract it
// from the app. Real protection needs per-user login or app attestation.
export const requireAppToken = (req, _res, next) => {
    if (!config.appToken)
        return next(); // local development
    const got = Buffer.from(String(req.header("x-app-token") ?? ""));
    const want = Buffer.from(config.appToken);
    if (got.length !== want.length || !timingSafeEqual(got, want)) {
        return next(new HttpError(401, "Unauthorized"));
    }
    next();
};
