import { z } from "zod";

export const notificationEmailInputSchema = z.object({ email: z.string().max(254) }).strict();
export const notificationTokenInputSchema = z.object({ token: z.string().min(1).max(128) }).strict();
export const notificationChannelUpdateInputSchema = z.object({ channel: z.enum(["email", "app", "telegram"]), enabled: z.boolean().optional(), groups: z.object({ waiting: z.boolean().optional(), completed: z.boolean().optional(), failures: z.boolean().optional() }).strict().optional() }).strict();
export const notificationAlertUpdateInputSchema = z.object({ sound: z.boolean().optional(), highlight: z.boolean().optional() }).strict().refine((input) => input.sound !== undefined || input.highlight !== undefined);
export const notificationInboxListInputSchema = z.object({ cursor: z.string().max(200).optional() }).strict();
export const notificationInboxItemInputSchema = z.object({ id: z.string().uuid() }).strict();
