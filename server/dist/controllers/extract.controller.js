import { asyncHandler } from "../middleware/error";
import { extractProducts } from "../services/extract.service";
export const postExtract = asyncHandler(async (req, res) => {
    const result = await extractProducts(req.body);
    res.json(result);
});
