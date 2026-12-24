import type { RouterOutputs } from "@flow-dev/api";
import { trpcData } from "@/lib/trpc/error";
import { ACTION_FAILED, FAILURE_TEXT, ILLUSTRATION_CANCELLED } from "./comprehensionCopy";
import type { IllustrationSlot } from "./experienceContract";

export type ComprehensionView = RouterOutputs["comprehension"]["view"];
export type ExperienceView = NonNullable<ComprehensionView["experience"]>;
export type RequestView = NonNullable<ComprehensionView["request"]>;
export type Relation = ComprehensionView["source"]["relations"][number];
export type SourceRef = { projectId: string; sourceType: string; ref: string };
export type ActionFailure = { reason: string | null; message: string };

const IMAGE_ROUTE = "/api/comprehension-images";

export const isActive = (request: { state: string } | null | undefined) => request?.state === "queued" || request?.state === "running";

export function hasActiveRequest(view: ComprehensionView) {
  return isActive(view.request) || (view.experience?.illustrations.some((item) => isActive(item.request)) ?? false);
}

export function actionFailure(error: unknown): ActionFailure {
  const data = trpcData(error);
  const reason = data && "reason" in data && typeof data.reason === "string" ? data.reason : null;
  const message = reason && error instanceof Error ? error.message : ACTION_FAILED;
  return { reason, message };
}

function slotStatus(item: ExperienceView["illustrations"][number]): IllustrationSlot["status"] {
  if (isActive(item.request)) return "preparing";
  if (item.request?.state === "failed") return "failed";
  return item.imageId ? "ready" : "failed";
}

function slotReason(request: RequestView | null) {
  if (request?.state === "failed" && request.reason) return FAILURE_TEXT[request.reason];
  return request?.state === "cancelled" ? ILLUSTRATION_CANCELLED : null;
}

export function illustrationSlots(experience: ExperienceView): IllustrationSlot[] {
  return experience.illustrations.map((item) => ({ key: item.key, imageUrl: item.imageId ? `${IMAGE_ROUTE}/${encodeURIComponent(item.imageId)}` : null, altText: item.altText, status: slotStatus(item), reasonText: slotReason(item.request) }));
}
