import type { ExperienceView, ItemState, RequestView } from "./comprehensionViews";

type Accessible = { outdated: boolean; origin?: ExperienceView["origin"] };

export function comprehensionItemState(accessible: Accessible | null, request: { state: RequestView["state"] } | null): ItemState {
  if (accessible && accessible.origin !== "partial") return accessible.outdated ? "outdated" : "ready";
  if (request?.state === "queued" || request?.state === "running") return "generating";
  return request?.state === "failed" ? "failed" : "none";
}
