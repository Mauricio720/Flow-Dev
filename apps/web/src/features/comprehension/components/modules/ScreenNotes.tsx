import { NOTES_LABEL } from "../../interactiveCopy";
import type { ModuleAccess } from "../../moduleContract";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { NoteMark } from "./NoteMark";
import type { Screen } from "./ScreenPreview";

export function ScreenNotes({ notes, access }: { notes: Screen["notes"]; access: ModuleAccess }) {
  if (!notes.length) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs text-ink-3">{NOTES_LABEL}</p>
      <ol aria-label={NOTES_LABEL} className="space-y-3">
        {notes.map((note, index) => (
          <li key={index} className="flex items-start gap-2 text-sm text-ink-2">
            <NoteMark position={index + 1} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{note.text} <span className="-my-2 inline-flex align-middle"><EvidenceButton label={note.text} unitIds={note.unitIds} access={access} /></span></span>
          </li>
        ))}
      </ol>
    </div>
  );
}
