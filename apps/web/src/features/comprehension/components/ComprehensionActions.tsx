import { Button } from "@/components/ui/button";
import { ACTIONS_LABEL, BLOCKED_TEXT, CANCEL, GENERATE, NEWER_VERSION, NO_EXPERIENCE, READY, REGENERATE, RETRY, SOURCE_CHANGED, UPDATE } from "../comprehensionCopy";
import { isActive, type ComprehensionView } from "../comprehensionModel";
import { RequestNotice } from "./RequestNotice";

type Props = { view: ComprehensionView; busy: boolean; onGenerate: () => void; onCancel: (requestId: string) => void };

function stateText({ experience, request }: ComprehensionView) {
  if (experience?.outdated) return SOURCE_CHANGED;
  if (experience && !experience.readable) return NEWER_VERSION;
  if (experience) return experience.origin === "partial" ? null : READY;
  return request ? null : NO_EXPERIENCE;
}

function generateLabel({ experience, request }: ComprehensionView) {
  if (request?.state === "failed") return RETRY;
  if (!experience) return GENERATE;
  return experience.outdated && experience.readable ? UPDATE : REGENERATE;
}

function Buttons({ view, busy, onGenerate, onCancel }: Props) {
  const { request, source } = view;
  if (request && isActive(request)) return request.state === "queued" ? <Button type="button" variant="outline" disabled={busy} onClick={() => onCancel(request.id)}>{CANCEL}</Button> : null;
  if (source.blocked) return <p className="text-sm text-ink-2">{BLOCKED_TEXT[source.blocked]}</p>;
  return <Button type="button" disabled={busy} onClick={onGenerate}>{generateLabel(view)}</Button>;
}

export function ComprehensionActions(props: Props) {
  const text = stateText(props.view);
  return (
    <div role="region" aria-label={ACTIONS_LABEL} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
      <div aria-live="polite" className="min-w-0 space-y-1">
        {text ? <p className="text-sm font-semibold text-ink">{text}</p> : null}
        <RequestNotice request={props.view.request} />
      </div>
      <Buttons {...props} />
    </div>
  );
}
