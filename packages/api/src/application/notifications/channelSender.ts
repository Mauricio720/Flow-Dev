export type ChannelMessage = { to: string; subject: string; html: string; text: string; idempotencyKey: string; telegram?: { code: string; userId: string; detail: unknown; questionProgress?: { sentKeys: string[]; record(questionKey: string): Promise<void> }; work: { projectName: string; issueNumber: number; issueTitle: string; workUrl: string } } };
export type NotificationChannel = "email" | "app" | "telegram";
export type ExternalNotificationChannel = Exclude<NotificationChannel, "app">;

export type ChannelSendFailure = {
  code: "rate_limited" | "unavailable" | "network" | "rejected" | "unauthorized" | "blocked";
  transient: boolean;
  retryAfterSeconds?: number;
};

export interface ChannelSender {
  send(message: ChannelMessage): Promise<{ providerId: string; formatFallback?: boolean }>;
}
