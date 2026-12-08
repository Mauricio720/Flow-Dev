import type { InboxPosition, NotificationInboxMaintenanceDao, NotificationInboxRecord } from "../../database/dao/notificationInboxDao";
import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import { NOTIFICATION_CATALOG, type NotificationEventCode, type NotificationGroup } from "./notificationCatalog";
import type { NotificationRelevance } from "./notificationRelevance";
import { inboxCutoff } from "./inboxRetention";

const MAX_CHECKED_PER_RUN = 100;
const MAX_DELETED_PER_RUN = 500;
const READ_WHEN_RESOLVED_GROUP: NotificationGroup = "waiting";
const RESOLVABLE_GROUPS: NotificationGroup[] = [READ_WHEN_RESOLVED_GROUP, "failures"];
const RESOLVABLE_KINDS = Object.entries(NOTIFICATION_CATALOG).filter(([, event]) => RESOLVABLE_GROUPS.includes(event.group)).map(([code]) => code);

export class InboxMaintenance {
  private after: InboxPosition | undefined;

  constructor(private readonly deps: { inbox: NotificationInboxMaintenanceDao; relevance: NotificationRelevance }) {}

  async runOnce(now: Date) {
    await this.deps.inbox.deleteOlderThan(inboxCutoff(now), MAX_DELETED_PER_RUN);
    const items = await this.deps.inbox.listUnresolved({ kinds: RESOLVABLE_KINDS, after: this.after, limit: MAX_CHECKED_PER_RUN });
    for (const item of items) await this.resolveWhenSettled(item, now);
    this.after = items.length < MAX_CHECKED_PER_RUN ? undefined : items.at(-1);
  }

  private async resolveWhenSettled(item: NotificationInboxRecord, now: Date) {
    if (await this.deps.relevance.isStillRelevant(asDelivery(item))) return;
    const markRead = NOTIFICATION_CATALOG[item.kind as NotificationEventCode].group === READ_WHEN_RESOLVED_GROUP;
    await this.deps.inbox.resolve({ id: item.id, at: now, markRead });
  }
}

function asDelivery(item: NotificationInboxRecord): NotificationDelivery {
  return { ...item, channel: "email", state: "pending", dueAt: item.createdAt, attempts: 0, nextAttemptAt: item.createdAt, sentAt: null, providerId: null, discardReason: null, lastError: null };
}
