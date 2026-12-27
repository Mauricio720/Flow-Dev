import type { ComprehensionView } from "@/features/comprehension";

export const DOCUMENT_MODES = ["experience", "text"] as const;
export type DocumentMode = (typeof DOCUMENT_MODES)[number];

const PARTIAL_ORIGIN = "partial";

export function hasReadableExperience(view: ComprehensionView | null) {
  return Boolean(view?.experience?.readable && view.experience.content);
}

export function isExperienceReady(view: ComprehensionView | null) {
  if (!view?.experience || !hasReadableExperience(view)) return false;
  return !view.experience.outdated && view.experience.origin !== PARTIAL_ORIGIN;
}

function isExperienceComing(view: ComprehensionView | null) {
  return view !== null && !view.source.blocked && view.request?.state !== "failed";
}

export function openingMode(view: ComprehensionView | null, awaitsExperience = false): DocumentMode {
  return isExperienceReady(view) || (awaitsExperience && isExperienceComing(view)) ? "experience" : "text";
}
