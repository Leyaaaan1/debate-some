import { ChatPromptTemplate } from "@langchain/core/prompts";
import { SystemMessage } from "@langchain/core/messages";
import type { Runnable } from "@langchain/core/runnables";
import type { z } from "zod";
import { chatModels } from "../providers/langchain.js";

// One agent = fixed system prompt + {input} + a model that returns your zod shape.
export function buildAgent<S extends z.ZodTypeAny>(
    system: string,
    schema: S
): Runnable<{ input: string }, z.infer<S>> {
    const prompt = ChatPromptTemplate.fromMessages([
        new SystemMessage(system), // a message object, so braces in the text are safe
        ["human", "{input}"],      // only this part is a template variable
    ]);
    const runs = chatModels.map(
        (m) => prompt.pipe(m.withStructuredOutput(schema as any) as Runnable<any, z.infer<S>>)
    );
    const [first, ...rest] = runs;
    return rest.length ? first.withFallbacks({ fallbacks: rest }) : first;
}