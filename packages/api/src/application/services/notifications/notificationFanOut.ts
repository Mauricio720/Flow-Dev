import type { NewNotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NewNotificationInbox } from "../../database/dao/notificationInboxDao";
import type { ExternalNotificationChannel, NotificationChannel } from "../../notifications/channelSender";
import { isBellOnly, NOTIFICATION_CATALOG } from "./notificationCatalog";
import { truncateAgentText } from "./agentTextTruncation";
import type { WorkNotificationEvent } from "./workNotificationRecorder";

const DISPATCH_DELAY_MS = 120_000;
type Preferences = Record<NotificationChannel, { enabled: boolean; groups: Record<"waiting" | "completed" | "failures", boolean>; lastFailureAt: Date | null }>;
type WorkContent = Record<string, unknown>;

type RecordInput = { event: WorkNotificationEvent; userId: string; now: Date; work: WorkContent };
type ChannelInput = Omit<RecordInput, "work"> & { preferences: Preferences; work?: WorkContent };

export function buildChannelRecords({ event, userId, preferences, now, work = {} }: ChannelInput) {
  const group = NOTIFICATION_CATALOG[event.code].group;
  const occurrenceKey = `${event.code}:${event.taskId}:${event.occurrence}`;
  const input = { event, userId, occurrenceKey, now, work };
  const inboxItem = preferences.app.enabled && preferences.app.groups[group] ? buildInboxItem(input) : null;
  return { inboxItem, deliveries: isBellOnly(event.code) ? [] : buildDeliveries(input) };
}

function buildInboxItem({ event, userId, occurrenceKey, now, work }: RecordInput & { occurrenceKey: string }): NewNotificationInbox {
  const detail = (isBellOnly(event.code) || event.code === "EV-29") && event.detail?.kind === "text" ? { detail: event.detail.text } : {};
  return { userId, taskId: event.taskId, projectId: event.projectId, kind: event.code, occurrenceKey, refs: event.refs, content: { ...work, ...event.content, ...detail }, createdAt: now };
}

function buildDeliveries({ event, userId, occurrenceKey, now, work }: RecordInput & { occurrenceKey: string }): NewNotificationDelivery[] {
  const dueAt = new Date(now.getTime() + DISPATCH_DELAY_MS);
  const content = { ...work, ...event.content, ...(event.detail ? { detail: truncateDetail(event.detail) } : {}) };
  const channels: ExternalNotificationChannel[] = ["email", "telegram"];
  return channels.map((channel) => ({ userId, taskId: event.taskId, projectId: event.projectId, channel, kind: event.code, occurrenceKey, refs: event.refs, content, dueAt, nextAttemptAt: dueAt }));
}

function truncateDetail(detail: NonNullable<WorkNotificationEvent["detail"]>) {
  return detail.kind === "text" ? { ...detail, text: truncateAgentText(detail.text) } : detail;
}
