import { setTimeout as sleep } from "node:timers/promises";
import { DocumentPreparation, type DocumentPreparationDeps } from "../application/services/terminal/documentPreparation";
import type { TerminalEventController } from "../controllers/terminalEventController";
import type { requireDatabase } from "./database/client";
import { DrizzlePreparingDocumentsDao } from "./database/dao/comprehension/drizzlePreparingDocumentsDao";

type Parts = Pick<DocumentPreparationDeps, "messages" | "hostId" | "now" | "log"> & { events: Pick<TerminalEventController, "prepare"> };

const wait = (ms: number, signal: AbortSignal) => sleep(ms, undefined, { signal }).catch(() => undefined);

export function buildDocumentPreparation(database: ReturnType<typeof requireDatabase>, { events, ...parts }: Parts) {
  return new DocumentPreparation({ ...parts, prepare: (sessionId) => events.prepare(sessionId), documents: new DrizzlePreparingDocumentsDao(database), wait });
}
