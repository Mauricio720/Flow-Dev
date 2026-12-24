import type { ItemState, RequestView } from "./comprehensionViews";

export function comprehensionItemState(accessible: { outdated: boolean } | null, request: { state: RequestView["state"] } | null): ItemState {
  if (accessible) return accessible.outdated ? "outdated" : "ready";
  if (request?.state === "queued" || request?.state === "running") return "generating";
  return request?.state === "failed" ? "failed" : "none";
}
