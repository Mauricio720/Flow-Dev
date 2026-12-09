import { SOURCE_CHANGED_NOTE } from "../workCopy";

export function SourceChangedNotice() {
  return <p role="alert" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink-2">{SOURCE_CHANGED_NOTE}</p>;
}
