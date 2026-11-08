
import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { postDebate, postTurn, postVerdict } from "../controllers/debate.controller.js";
import { PurchaseSchema, TurnSchema, VerdictRequestSchema } from "../schemas.js";

export const debateRoutes = Router();
debateRoutes.post("/", validateBody(PurchaseSchema), postDebate);
debateRoutes.post("/turn", validateBody(TurnSchema), postTurn);
debateRoutes.post("/verdict", validateBody(VerdictRequestSchema), postVerdict);
