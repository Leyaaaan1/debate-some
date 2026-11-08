// Save as server/src/controllers/debate.controller.ts
import { asyncHandler } from "../middleware/error.js";
import { runDebate } from "../services/debate.service.js";
import { runTurn, runVerdict } from "../services/turn.service.js";
export const postDebate = asyncHandler(async (req, res) => {
    const result = await runDebate(req.body);
    res.json(result);
});
export const postTurn = asyncHandler(async (req, res) => {
    const result = await runTurn(req.body);
    res.json(result);
});
export const postVerdict = asyncHandler(async (req, res) => {
    const result = await runVerdict(req.body);
    res.json(result);
});
