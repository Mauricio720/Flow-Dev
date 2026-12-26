import { and, eq, isNotNull } from "drizzle-orm";
import { automationRequestKey } from "../../../../application/services/automation/automationRequestKeys";
import type { Database } from "../../client";
import { taskAutomations } from "../../schema/tasks/automations";
import { taskPublications } from "../../schema/tasks/publications";

export class AutomationPublicationOwner {
  constructor(private readonly database: Database) {}
  async find(input: { taskId: string; publicationId: string; requestKey: string }) {
    const [direct] = await this.database.select({ id: taskAutomations.id }).from(taskAutomations).where(and(eq(taskAutomations.taskId, input.taskId), eq(taskAutomations.publicationId, input.publicationId))).limit(1);
    if (direct) return { automationId: direct.id };
    const rows = await this.database.select({ id: taskAutomations.id, sequence: taskAutomations.sequence }).from(taskAutomations).where(eq(taskAutomations.taskId, input.taskId));
    for (const row of rows) if (automationRequestKey({ automationId: row.id, sequence: row.sequence }) === input.requestKey) return { automationId: row.id };
    return this.openedAutomationOwner(input.taskId);
  }
  private async openedAutomationOwner(taskId: string) {
    const rows = await this.database.select({ id: taskAutomations.id, publicationId: taskAutomations.publicationId }).from(taskAutomations).where(and(eq(taskAutomations.taskId, taskId), isNotNull(taskAutomations.publicationId)));
    for (const row of rows) {
      const [opened] = await this.database.select({ id: taskPublications.id }).from(taskPublications).where(and(eq(taskPublications.id, row.publicationId!), eq(taskPublications.state, "opened"))).limit(1);
      if (opened) return { automationId: row.id };
    }
    return null;
  }
}
