import { z } from "zod";
import { aspectSchema, moduleBaseSchema, paneSchema } from "../pieces";
import { LIMITS } from "../limits";
export const comparisonModuleSchema = moduleBaseSchema.extend({ type: z.literal("comparison"), axis: z.enum(["right_wrong", "expected_observed", "before_after", "alternatives"]), panes: z.array(paneSchema).length(2), aspects: z.array(aspectSchema).max(LIMITS.aspects) });
