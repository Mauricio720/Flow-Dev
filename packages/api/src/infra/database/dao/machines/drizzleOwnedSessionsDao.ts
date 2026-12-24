import { and, eq, inArray, ne, or } from "drizzle-orm";
import type { OwnedSessionsDao } from "../../../../application/database/dao/ownedSessionsDao";
import { FINAL_SESSION_STATUSES } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskMachines, taskTerminalSessions } from "../../schema";

const sessions = taskTerminalSessions;

export class DrizzleOwnedSessionsDao implements OwnedSessionsDao {
  constructor(private readonly database: Database) {}

  async lostSessionIds({ sessionIds, hostId }: { sessionIds: string[]; hostId: string }) {
    if (sessionIds.length === 0) return [];
    const lost = or(inArray(sessions.status, [...FINAL_SESSION_STATUSES]), ne(taskMachines.hostId, hostId));
    const rows = await this.database.select({ id: sessions.id }).from(sessions).leftJoin(taskMachines, eq(taskMachines.taskId, sessions.taskId)).where(and(inArray(sessions.id, sessionIds), lost));
    return rows.map((row) => row.id);
  }
}
