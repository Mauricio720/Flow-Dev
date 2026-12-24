import { z } from "zod";

const SOURCE_TYPE_MAX_LENGTH = 64;
const REF_MAX_LENGTH = 1024;
const ILLUSTRATION_KEY_MAX_LENGTH = 80;

const sourceShape = {
  projectId: z.string().uuid(),
  sourceType: z.string().min(1).max(SOURCE_TYPE_MAX_LENGTH),
  ref: z.string().min(1).max(REF_MAX_LENGTH),
};

export const comprehensionSourceInputSchema = z.strictObject(sourceShape);
export const comprehensionCancelInputSchema = z.strictObject({ ...sourceShape, requestId: z.string().uuid() });
export const comprehensionRedoInputSchema = z.strictObject({ projectId: z.string().uuid(), experienceId: z.string().uuid(), key: z.string().min(1).max(ILLUSTRATION_KEY_MAX_LENGTH) });
