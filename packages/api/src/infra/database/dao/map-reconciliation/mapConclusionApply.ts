import type { PlannedChange } from "../../../../application/application-map/planMapChanges";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import type { RemovalList } from "../../../../application/application-map/removalSet";
import type { Tx } from "../application-map/mapChangeWriter";
import { writeChanges } from "../application-map/mapChangeWriter";
import { placeEntities } from "../application-map/mapPlacement";
import { insertRevisions } from "../application-map/mapRevisionWriter";
import { removeListedItems } from "../application-map/mapRemovalWriter";
import { readMapSnapshot } from "../application-map/mapSnapshot";

export async function applyConclusion(tx: Tx, input: { mapId: string; projectId: string; taskId: string; actorId: string; at: Date; snapshot: MapSnapshot; revisionFrom: number; changes: PlannedChange[]; removals: RemovalList["items"] }) {
  const removalKeys = new Set(input.removals.map((item) => `${item.kind}:${item.id}`));
  const writes = input.changes.filter((change) => change.action !== "removed" || !removalKeys.has(`${change.kind}:${change.id}`));
  await removeListedItems(tx, input.removals, { mapId: input.mapId, now: input.at });
  await writeChanges(tx, writes, { mapId: input.mapId, now: input.at });
  const after = await readMapSnapshot(tx, input.projectId);
  if (!after) throw new Error("O mapa não está disponível para gravar a conclusão.");
  await placeEntities(tx, after, input.changes);
  await insertRevisions(tx, { mapId: input.mapId, userId: input.actorId, requestId: null, taskId: input.taskId, changes: input.changes, snapshot: input.snapshot, start: input.revisionFrom, now: input.at });
}
