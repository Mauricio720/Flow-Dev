import { z } from "zod";

export const notificationEmailInputSchema = z.object({ email: z.string().max(254) }).strict();
export const notificationTokenInputSchema = z.object({ token: z.string().min(1).max(128) }).strict();
export const notificationSettingsUpdateInputSchema = z.object({ enabled: z.boolean().optional(), groups: z.object({ waiting: z.boolean().optional(), completed: z.boolean().optional(), failures: z.boolean().optional() }).strict().optional() }).strict();
