import { Button } from "@/components/ui/button";
import { BLOCKED_TEXT, NEWER_VERSION, RequestNotice, RETRY, SOURCE_CHANGED, type AutomaticComprehension, type ComprehensionView } from "@/features/comprehension";
import { DOCUMENT_ARRIVED, DOCUMENT_PREPARING, DOCUMENT_STATE_LABEL, DOCUMENT_TEXT_ONLY } from "../documentReadingCopy";

type Props = { reading: AutomaticComprehension; arrived: boolean };

function stateText({ experience, source }: ComprehensionView) {
  if (source.blocked) return `${BLOCKED_TEXT[source.blocked]} ${DOCUMENT_TEXT_ONLY}`;
  if (experience?.outdated) return SOURCE_CHANGED;
  return experience && !experience.readable ? NEWER_VERSION : null;
}

function noticeText({ reading, arrived }: Props) {
  const { view, busy } = reading;
  const text = view ? stateText(view) : null;
  if (text) return text;
  if (arrived) return DOCUMENT_ARRIVED;
  return busy && view && !view.request && !view.experience ? DOCUMENT_PREPARING : null;
}

export function DocumentState({ reading, arrived }: Props) {
  const { view, failure, busy, retry } = reading;
  const request = view?.request ?? null;
  const text = noticeText({ reading, arrived });
  const failed = failure !== null || request?.state === "failed";
  return (
    <div aria-label={DOCUMENT_STATE_LABEL} role="group" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
      <div aria-live="polite" className="min-w-0 space-y-1">
        {text ? <p className="text-sm text-ink-2">{text}</p> : null}
        <RequestNotice request={request} />
        {failure ? <p role="alert" className="text-sm text-destructive">{failure.message}</p> : null}
      </div>
      {failed ? <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void retry()}>{RETRY}</Button> : null}
    </div>
  );
}
