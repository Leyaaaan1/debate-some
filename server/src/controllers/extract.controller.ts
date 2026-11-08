import { asyncHandler } from "../middleware/error.js";
import { extractProducts } from "../services/extract.service.js";
import type { ExtractRequest } from "../schemas.js";

export const postExtract = asyncHandler(async (req, res) => {
    const result = await extractProducts(req.body as ExtractRequest);
    res.json(result);
});