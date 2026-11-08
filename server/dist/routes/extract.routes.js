import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { postExtract } from "../controllers/extract.controller.js";
import { ExtractRequestSchema } from "../schemas.js";
export const extractRoutes = Router();
extractRoutes.post("/", validateBody(ExtractRequestSchema), postExtract);
