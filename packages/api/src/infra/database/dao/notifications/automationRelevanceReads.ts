import { and, eq } from "drizzle-orm";
import type { AutomationRelevanceReads as AutomationRelevanceReadsContract } from "../../../../application/database/dao/notifications/automationRelevanceReads";
import type { NotificationDelivery } from "../../../../application/database/dao/notificationDeliveryDao";
import type { Database } from "../../client";
import { taskAutomations } from "../../schema/tasks/automations";

export class AutomationRelevanceReads implements AutomationRelevanceReadsContract {
  constructor(private readonly database: Database) {}
  async pauseIsCurrent(delivery: NotificationDelivery) {
    const automationId = delivery.refs.automationId;
    const revision = Number(delivery.occurrenceKey.split(":").at(-1));
    if (delivery.kind !== "EV-29" || typeof automationId !== "string" || !Number.isInteger(revision)) return false;
    const [row] = await this.database.select({ id: taskAutomations.id }).from(taskAutomations).where(and(eq(taskAutomations.id, automationId), eq(taskAutomations.taskId, delivery.taskId ?? ""), eq(taskAutomations.state, "paused"), eq(taskAutomations.revision, revision))).limit(1);
    return Boolean(row);
  }
}
