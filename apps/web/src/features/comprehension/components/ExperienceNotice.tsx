import { LEGACY_NOTICE, PARTIAL_NOTICE } from "../comprehensionCopy";
import type { ExperienceView } from "../comprehensionModel";

const NOTICE_TEXT: Partial<Record<NonNullable<ExperienceView["origin"]>, string>> = { legacy: LEGACY_NOTICE, partial: PARTIAL_NOTICE };

export function ExperienceNotice({ origin }: { origin: ExperienceView["origin"] }) {
  const text = origin ? NOTICE_TEXT[origin] : undefined;
  if (!text) return null;
  return <p role="note" className="rounded-md border border-dashed border-ink-3 px-3 py-2 text-sm text-ink-2">{text}</p>;
}
