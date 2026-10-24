import { Router } from "express";
import { validateBody } from "../middleware/validate";
import { postDebate } from "../controllers/debate.controller";
import { PurchaseSchema } from "../schemas";

export const debateRoutes = Router();
debateRoutes.post("/", validateBody(PurchaseSchema), postDebate);