import { asyncHandler } from "../middleware/error.js";
import { extractProducts } from "../services/extract.service.js";
export const postExtract = asyncHandler(async (req, res) => {
    const result = await extractProducts(req.body);
    res.json(result);
});
