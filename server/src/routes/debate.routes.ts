
import { Router } from "express";
import { validateBody } from "../middleware/validate";
import { postDebate, postTurn, postVerdict } from "../controllers/debate.controller";
import { PurchaseSchema, TurnSchema, VerdictRequestSchema } from "../schemas";

export const debateRoutes = Router();
debateRoutes.post("/", validateBody(PurchaseSchema), postDebate);
debateRoutes.post("/turn", validateBody(TurnSchema), postTurn);
debateRoutes.post("/verdict", validateBody(VerdictRequestSchema), postVerdict);
