import { asyncHandler } from "../middleware/error";
import { extractProducts } from "../services/extract.service";
import type { ExtractRequest } from "../schemas";

export const postExtract = asyncHandler(async (req, res) => {
    const result = await extractProducts(req.body as ExtractRequest);
    res.json(result);
});