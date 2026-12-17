import type { DirectExecutionFinishDao } from "../../../../application/database/dao/directExecutionFinishDao";
import type { Database } from "../../client";
import { taskTerminalSessions } from "../../schema";
import { and } from "drizzle-orm";
import { finishedTurnCondition, withoutExecutionReview } from "./directExecutionFinishConditions";

const sessions = taskTerminalSessions;

export class DrizzleDirectExecutionFinishDao implements DirectExecutionFinishDao {
  constructor(private readonly database: Database) {}

  async finishedSessionIds(hostId: string) {
    const rows = await this.database.select({ id: sessions.id }).from(sessions).where(and(finishedTurnCondition(hostId), withoutExecutionReview));
    return rows.map((row) => row.id);
  }
}
