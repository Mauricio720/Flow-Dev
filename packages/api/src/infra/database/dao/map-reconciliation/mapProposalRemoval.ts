import { asc, eq } from "drizzle-orm";
import { planMapChanges } from "../../../../application/application-map/planMapChanges";
import type { RemovalList } from "../../../../application/application-map/removalSet";
import type { Operation } from "../../../../application/application-map/mapOperations";
import type { ReadReference } from "../../../../application/application-map/mapReferences";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import type { Database } from "../../client";
import { taskMapLinks } from "../../schema";
import { makeRemovalList } from "../application-map/mapRemovalWriter";
import { readMapSnapshot } from "../application-map/mapSnapshot";
import { snapshotReferences } from "../../../../application/application-map/snapshotReferences";

export async function readProposalMap(database: Database, input: { taskId: string; projectId: string }) {
  return database.transaction(async (tx) => {
    const links = await tx.select().from(taskMapLinks).where(eq(taskMapLinks.taskId, input.taskId)).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
    const snapshot = await readMapSnapshot(tx, input.projectId);
    return { links, snapshot, references: snapshot ? snapshotReferences(snapshot) : [] };
  });
}

export function proposalRemoval(operations: Operation[], snapshot: MapSnapshot, references: ReadReference[]): RemovalList {
  return makeRemovalList(snapshot, planMapChanges({ snapshot, references, operations }).removalTargets);
}
