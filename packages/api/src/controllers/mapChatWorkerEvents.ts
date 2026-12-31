import type { MapChatClaim } from "../application/database/dao/mapChatWorkerDao";

export function logMapChatRequest(claim: MapChatClaim, result: { status: string; durationMs: number; received: number; contextBytes?: number; choice?: { provider: string; model: string; effort: string }; reason?: string; applied?: number; refused?: Record<string, number> }) {
  console.info(JSON.stringify({ event: "application_map_request", requestId: claim.requestId, projectId: claim.projectId, provider: result.choice?.provider, model: result.choice?.model, effort: result.choice?.effort, durationMs: result.durationMs, result: result.status, received: result.received, applied: result.applied, refused: result.refused, contextBytes: result.contextBytes, reason: result.reason }));
}
