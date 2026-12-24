import { z } from "zod";

export const skillHumanCatalogInputSchema = z.strictObject({ projectId: z.string().uuid() });
