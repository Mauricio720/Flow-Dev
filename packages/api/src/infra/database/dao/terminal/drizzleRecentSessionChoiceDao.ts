import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { RecentChoiceQuery, RecentSessionChoiceDao } from "../../../../application/database/dao/recentSessionChoiceDao";
import type { SessionAgent } from "../../../../application/terminal/sessionAgentCatalog";
import type { Database } from "../../client";
import { taskTerminalSessions } from "../../schema";

export class DrizzleRecentSessionChoiceDao implements RecentSessionChoiceDao {
  constructor(private readonly database: Database) {}

  async latest(query: RecentChoiceQuery) {
    const sessions = taskTerminalSessions;
    const [row] = await this.database.select({ agent: sessions.agent, model: sessions.model, effort: sessions.effort }).from(sessions)
      .where(and(eq(sessions.projectId, query.projectId), eq(sessions.userId, query.userId), eq(sessions.purpose, query.purpose), isNotNull(sessions.model), isNotNull(sessions.effort)))
      .orderBy(desc(sessions.openedAt)).limit(1);
    if (!row?.model || !row.effort) return null;
    return { agent: row.agent as SessionAgent, model: row.model, effort: row.effort };
  }
}
