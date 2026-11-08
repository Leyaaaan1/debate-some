import { buildAgent } from "./agent.js";
import { ADVOCATE, JUDGE, SKEPTIC } from "../prompts/debate.js";
import { ArgumentSchema, VerdictSchema } from "../schemas.js";
export const advocateChain = buildAgent(ADVOCATE, ArgumentSchema);
export const skepticChain = buildAgent(SKEPTIC, ArgumentSchema);
export const judgeChain = buildAgent(JUDGE, VerdictSchema);
