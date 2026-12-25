import { z } from "zod";
import { moduleBaseSchema, textSchema } from "../pieces";
export const textModuleSchema = moduleBaseSchema.extend({ type: z.literal("text"), body: z.string().min(1).max(4000) });
