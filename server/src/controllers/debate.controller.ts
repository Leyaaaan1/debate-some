import { asyncHandler } from "../middleware/error";
import { runDebate } from "../services/debate.service";
import type { Purchase } from "../schemas";

export const postDebate = asyncHandler(async (req, res) => {
    const result = await runDebate(req.body as Purchase);
    res.json(result);
});
