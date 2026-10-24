import { Router } from "express";
import { validateBody } from "../middleware/validate";
import { postExtract } from "../controllers/extract.controller";
import { ExtractRequestSchema } from "../schemas";

export const extractRoutes = Router();
extractRoutes.post("/", validateBody(ExtractRequestSchema), postExtract);