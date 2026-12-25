import type { RequestView } from "../../comprehension/comprehensionViews";
import type { StoredRequest } from "../../database/dao/comprehensionDao";
import { machineName } from "../machines/machineName";
import type { ComprehensionDeps } from "./comprehensionContext";

const STALLED_AFTER_MS = 2 * 60 * 1000;

export async function requestView(deps: ComprehensionDeps, request: StoredRequest): Promise<RequestView> {
  return { id: request.id, kind: request.kind, state: request.state, reason: request.reason, createdAt: request.createdAt.toISOString(), stalledMachine: await stalledMachine(deps, request), stage: request.stage };
}

async function stalledMachine(deps: ComprehensionDeps, request: StoredRequest) {
  const now = deps.now();
  if (request.state !== "queued" || now.getTime() - request.createdAt.getTime() <= STALLED_AFTER_MS) return null;
  const busy = await deps.dao.hostBusy({ hostId: request.hostId, kind: request.kind, now });
  return busy ? null : machineName(request.hostId);
}
