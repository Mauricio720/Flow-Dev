import { z } from "zod";

const uuid = z.string().uuid();
export const mapGuidesByEntitySchema = z.object({ projectId: uuid, entityId: uuid });
export const mapGuidesOptionsSchema = z.object({ projectId: uuid });
export const mapGuidesAddSchema = z.object({ projectId: uuid, entityId: uuid, kind: z.enum(["skill", "rule", "spec"]), path: z.string().trim().min(1).max(1024) });
export const mapGuidesRemoveSchema = z.object({ projectId: uuid, guideId: uuid });
