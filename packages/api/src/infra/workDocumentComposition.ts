import { createWorkDocumentCapture } from "../application/services/work-documents/workDocumentCapture";
import { PlannedSetReader } from "../application/services/work-documents/plannedSetReader";
import { WorkDocumentReader } from "../application/services/work-documents/workDocumentReader";
import { WorkDocumentRequester, type RequestFailureLog } from "../application/services/work-documents/workDocumentRequester";
import { WorkDocumentRounds } from "../application/services/work-documents/workDocumentRounds";
import { WorkDocumentSource, type WorkReadAccess } from "../application/services/work-documents/workDocumentSource";
import type { requireDatabase } from "./database/client";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleComprehensionDao } from "./database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleWorkDocumentDao } from "./database/dao/work-documents/drizzleWorkDocumentDao";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { machineIdentity } from "./terminal/machineIdentity";

type Database = ReturnType<typeof requireDatabase>;

const logFailure: RequestFailureLog = (event) => { process.stderr.write(`${JSON.stringify(event)}\n`); };

function createReader(database: Database) {
  const documents = new DrizzleWorkDocumentDao(database);
  return new WorkDocumentReader(documents, new PlannedSetReader({ sets: new DrizzleTaskSetReadDao(database), documents }));
}

export function createWorkDocumentSource(database: Database, provided?: WorkReadAccess) {
  let access = provided;
  const repositories = () => (access ??= createRepositoryAccessService(database));
  return new WorkDocumentSource({ works: new DrizzleWorkDocumentDao(database), reader: createReader(database), repositories });
}

export function createWorkDocumentRequester(database: Database, hostId = machineIdentity()) {
  return new WorkDocumentRequester({ reader: createReader(database), dao: new DrizzleComprehensionDao(database), hostId, log: logFailure });
}

export function createWorkDocumentCapturePoints(database: Database, hostId?: string) {
  return createWorkDocumentCapture({ works: new DrizzleWorkDocumentDao(database), requester: createWorkDocumentRequester(database, hostId), log: logFailure });
}

export function createWorkDocumentRounds(database: Database, hostId?: string) {
  return new WorkDocumentRounds(createWorkDocumentRequester(database, hostId));
}
