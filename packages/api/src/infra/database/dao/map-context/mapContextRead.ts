import type { MapContextInput } from "../../../../application/services/map-context/mapContextTypes";
import type { Database } from "../../client";
import { readLinkRows, readMapRows } from "./mapContextRows";
import { mapContextTargets } from "./mapContextTargets";

export async function readMapContext(database: Database, taskId: string, projectId: string): Promise<MapContextInput | null> {
  const rows = await readLinkRows(database, taskId, projectId);
  if (!rows.length) return null;
  const map = await readMapRows(database, rows);
  return { issueNumber: rows[0]!.issueNumber, targets: mapContextTargets(rows, map) };
}
