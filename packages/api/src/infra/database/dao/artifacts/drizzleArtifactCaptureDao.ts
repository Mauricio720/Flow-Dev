import { and, desc, eq, gt, isNotNull, like } from "drizzle-orm";
import type { ArtifactCaptureDao, ArtifactCaptureStore, CaptureSession, TouchedFile } from "../../../../application/database/dao/artifactCaptureDao";
import type { Database } from "../../client";
import { taskMachines, taskTerminalEvents, taskTerminalSessions } from "../../schema";
import { lockSessionWithFolder } from "../terminal/lockedSessionFolder";
import { captureFoldersOf } from "./sessionCaptureFolders";
import { discoversSpecFiles } from "../../../../application/services/terminal/specArtifactRule";
import { findLatestVersion, insertFailure, insertVersion, removeFailure } from "./artifactVersionWrites";

const FILE_EDIT_KIND = "file_edit";
const MARKDOWN_PATTERN = "%.md";

class DrizzleArtifactCaptureStore implements ArtifactCaptureStore {
  constructor(private readonly database: Database) {}

  async touchedSince(sessionId: string, since: Date | null): Promise<TouchedFile[]> {
    const filters = [eq(taskTerminalEvents.sessionId, sessionId), eq(taskTerminalEvents.kind, FILE_EDIT_KIND), isNotNull(taskTerminalEvents.skill), isNotNull(taskTerminalEvents.path), like(taskTerminalEvents.path, MARKDOWN_PATTERN)];
    if (since) filters.push(gt(taskTerminalEvents.occurredAt, since));
    const rows = await this.database.selectDistinctOn([taskTerminalEvents.path], { path: taskTerminalEvents.path, skill: taskTerminalEvents.skill, occurredAt: taskTerminalEvents.occurredAt }).from(taskTerminalEvents).where(and(...filters)).orderBy(taskTerminalEvents.path, desc(taskTerminalEvents.occurredAt));
    return rows.map((row) => ({ path: row.path!, skill: row.skill!, occurredAt: row.occurredAt }));
  }

  latestVersion(taskId: string, relativePath: string) {
    return findLatestVersion(this.database, taskId, relativePath);
  }

  appendVersion(input: Parameters<ArtifactCaptureStore["appendVersion"]>[0]) {
    return insertVersion(this.database, input);
  }

  recordFailure(input: Parameters<ArtifactCaptureStore["recordFailure"]>[0]) {
    return insertFailure(this.database, input);
  }

  clearFailure(taskId: string, relativePath: string) {
    return removeFailure(this.database, taskId, relativePath);
  }

  async markCaptured(sessionId: string, at: Date) {
    await this.database.update(taskTerminalSessions).set({ lastCaptureAt: at }).where(eq(taskTerminalSessions.id, sessionId));
  }
}

async function ownedElsewhere(database: Database, session: { taskId: string; hostId: string | null }) {
  if (!session.hostId) return false;
  const [owner] = await database.select({ hostId: taskMachines.hostId }).from(taskMachines).where(eq(taskMachines.taskId, session.taskId)).limit(1);
  return owner !== undefined && owner.hostId !== session.hostId;
}

export class DrizzleArtifactCaptureDao implements ArtifactCaptureDao {
  constructor(private readonly database: Database) {}

  withCaptureLock<T>(sessionId: string, work: (session: CaptureSession, store: ArtifactCaptureStore) => Promise<T>): Promise<T | null> {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const found = await lockSessionWithFolder(database, sessionId);
      if (!found || await ownedElsewhere(database, found.row)) return null;
      const { row } = found;
      const captureFolders = await captureFoldersOf(database, found);
      const specFilesSince = discoversSpecFiles(row) ? row.startedAt ?? row.openedAt : null;
      const session: CaptureSession = { id: row.id, taskId: row.taskId, projectId: row.projectId, checkoutPath: row.checkoutPath, lastCaptureAt: row.lastCaptureAt, captureFolders, specFilesSince };
      return work(session, new DrizzleArtifactCaptureStore(database));
    });
  }
}
