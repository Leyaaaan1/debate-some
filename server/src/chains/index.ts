import { buildAgent } from "./agent";
import { ADVOCATE, SKEPTIC, JUDGE } from "../prompts/debate";
import { ArgumentSchema, VerdictSchema } from "../schemas";

export const advocateChain = buildAgent(ADVOCATE, ArgumentSchema);
export const skepticChain = buildAgent(SKEPTIC, ArgumentSchema);
export const judgeChain = buildAgent(JUDGE, VerdictSchema);