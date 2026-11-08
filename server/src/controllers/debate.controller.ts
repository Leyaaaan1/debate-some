// Save as server/src/controllers/debate.controller.ts
import { asyncHandler } from "../middleware/error.js";
import { runDebate } from "../services/debate.service.js";
import { runTurn, runVerdict } from "../services/turn.service.js";
import type { Purchase, TurnRequest, VerdictRequest } from "../schemas.js";

export const postDebate = asyncHandler(async (req, res) => {
    const result = await runDebate(req.body as Purchase);
    res.json(result);
});

export const postTurn = asyncHandler(async (req, res) => {
    const result = await runTurn(req.body as TurnRequest);
    res.json(result);
});

export const postVerdict = asyncHandler(async (req, res) => {
    const result = await runVerdict(req.body as VerdictRequest);
    res.json(result);
});