import { Button } from "@/components/ui/button";
import { BLOCKED_TEXT, NEWER_VERSION, RequestNotice, RETRY, SOURCE_CHANGED, type AutomaticComprehension, type ComprehensionView } from "@/features/comprehension";
import { DOCUMENT_ARRIVED, DOCUMENT_PREPARING, DOCUMENT_STATE_LABEL, DOCUMENT_TEXT_ONLY, GENERATE_NEW_FORMAT, OLD_FORMAT_NOTICE } from "../documentReadingCopy";

type Props = { reading: AutomaticComprehension; arrived: boolean };

function stateText({ experience, source }: ComprehensionView) {
  if (source.blocked) return `${BLOCKED_TEXT[source.blocked]} ${DOCUMENT_TEXT_ONLY}`;
  if (experience?.outdated) return SOURCE_CHANGED;
  return experience && !experience.readable ? NEWER_VERSION : null;
}

const offersNewFormat = ({ view, failure }: AutomaticComprehension) => Boolean(view?.oldFormat && !view.request && !failure);

function noticeText({ reading, arrived }: Props) {
  const { view, busy } = reading;
  const text = view ? stateText(view) : null;
  if (text) return text;
  if (arrived && !view?.oldFormat) return DOCUMENT_ARRIVED;
  if (offersNewFormat(reading)) return OLD_FORMAT_NOTICE;
  return busy && view && !view.request && !view.experience ? DOCUMENT_PREPARING : null;
}

export function DocumentState({ reading, arrived }: Props) {
  const { view, failure, busy, retry, reformat } = reading;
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
      {offersNewFormat(reading) ? <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void reformat()}>{GENERATE_NEW_FORMAT}</Button> : null}
    </div>
  );
}
