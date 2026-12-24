import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { NewPublication, PublicationDao, PublicationRecord } from "../../../../application/database/dao/publicationDao";
import type { Database } from "../../client";
import { taskPublications } from "../../schema";
import { readPublicationRecords, readPublicationRecord } from "./drizzlePublicationReads";
import { claimOrCheckMachine } from "../machines/claimOrCheckMachine";

export class DrizzlePublicationDao implements PublicationDao {
  constructor(private readonly database: Database) {}

  async insertPublishing(input: NewPublication) {
    try {
      const [row] = await this.database.transaction(async (tx) => {
        const database = tx as unknown as Database;
        await claimOrCheckMachine(database, { taskId: input.taskId, hostId: input.hostId, actorId: input.startedBy });
        return database.insert(taskPublications).values(input).returning();
      });
      return row as PublicationRecord;
    } catch (error) {
      if (isPublishingConflict(error)) return "conflict";
      throw error;
    }
  }

  findByRequestKey(input: { startedBy: string; requestKey: string }) {
    return readPublicationRecord(this.database, and(eq(taskPublications.startedBy, input.startedBy), eq(taskPublications.requestKey, input.requestKey)));
  }

  latestForTask(taskId: string) {
    return readPublicationRecord(this.database, eq(taskPublications.taskId, taskId), true);
  }

  lastOpenedForTask(taskId: string) {
    return readPublicationRecord(this.database, and(eq(taskPublications.taskId, taskId), eq(taskPublications.state, "opened")), true);
  }

  listPublishingForHost(hostId: string) {
    return readPublicationRecords(this.database, and(eq(taskPublications.hostId, hostId), eq(taskPublications.state, "publishing")));
  }

  async attachSession(input: { id: string; sessionId: string; revision: number }) {
    const rows = await this.database.update(taskPublications).set({ sessionId: input.sessionId, revision: sql`${taskPublications.revision} + 1` }).where(and(eq(taskPublications.id, input.id), eq(taskPublications.revision, input.revision), eq(taskPublications.state, "publishing"), isNull(taskPublications.sessionId))).returning({ id: taskPublications.id });
    return rows.length > 0;
  }

  async finish(input: Parameters<PublicationDao["finish"]>[0]) {
    const rows = await this.database.update(taskPublications).set({ state: input.state, prUrl: input.prUrl, reason: input.reason, report: input.report, finishedAt: input.at, revision: sql`${taskPublications.revision} + 1` }).where(and(eq(taskPublications.id, input.id), eq(taskPublications.revision, input.revision), eq(taskPublications.state, "publishing"))).returning({ id: taskPublications.id });
    return rows.length > 0;
  }
}

function isPublishingConflict(error: unknown) {
  const cause = (error as { cause?: { constraint_name?: string; code?: string }; constraint_name?: string; code?: string }).cause ?? error as { constraint_name?: string; code?: string };
  return cause.code === "23505" && cause.constraint_name === "task_publications_task_publishing_unique";
}
