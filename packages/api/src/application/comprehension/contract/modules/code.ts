import { z } from "zod";
import { aspectSchema, moduleBaseSchema, paneSchema } from "../pieces";
import { LIMITS } from "../limits";
export const codeModuleSchema = moduleBaseSchema.extend({ type: z.literal("code"), pane: paneSchema, aspects: z.array(aspectSchema).max(LIMITS.aspects) });
