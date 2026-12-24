import { discardedText, MISSING_ROLE_TEXT, MISSING_ROLES_LABEL, UNCOVERED_LABEL, UNREAD_LABEL, UNREAD_REASON_TEXT } from "../comprehensionCopy";
import type { ComprehensionView, ExperienceView } from "../comprehensionModel";
import type { SourceTarget } from "./SourceViewer";

type Report = NonNullable<ExperienceView["report"]>;
type Roles = ComprehensionView["source"]["profile"]["roles"];
type Props = { report: Report | null; roles: Roles; unread: ComprehensionView["source"]["unread"]; onOpenSection: (target: SourceTarget) => void };

function Uncovered({ sections, onOpenSection }: { sections: Report["uncovered"]; onOpenSection: Props["onOpenSection"] }) {
  if (!sections.length) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-xs text-ink-3">{UNCOVERED_LABEL}</h3>
      <ul aria-label={UNCOVERED_LABEL}>
        {sections.map((section) => (
          <li key={`${section.path}-${section.start}`}>
            <button type="button" className="text-left text-sm text-ink underline [overflow-wrap:anywhere]" onClick={() => onOpenSection({ path: section.path, range: { start: section.start, end: section.end } })}>{section.heading}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MissingRoles({ missing, roles }: { missing: string[]; roles: Roles }) {
  if (!missing.length) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-xs text-ink-3">{MISSING_ROLES_LABEL}</h3>
      <ul aria-label={MISSING_ROLES_LABEL} className="text-sm text-ink-2">
        {missing.map((id) => <li key={id}><span className="font-medium text-ink">{roles.find((role) => role.id === id)?.label ?? id}</span>: {MISSING_ROLE_TEXT}</li>)}
      </ul>
    </div>
  );
}

function Unread({ unread }: { unread: Props["unread"] }) {
  if (!unread.length) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-xs text-ink-3">{UNREAD_LABEL}</h3>
      <ul aria-label={UNREAD_LABEL} className="text-sm text-ink-2">
        {unread.map((item, index) => <li key={`${item.path}-${index}`}><span className="font-mono text-xs [overflow-wrap:anywhere]">{item.path}</span>: {UNREAD_REASON_TEXT[item.reason] ?? item.reason}</li>)}
      </ul>
    </div>
  );
}

export function FidelityReport({ report, roles, unread, onOpenSection }: Props) {
  return (
    <div className="space-y-3">
      {report?.discardedUnits ? <p className="text-sm font-medium text-ink">{discardedText(report.discardedUnits)}</p> : null}
      <Uncovered sections={report?.uncovered ?? []} onOpenSection={onOpenSection} />
      <MissingRoles missing={report?.missingRoles ?? []} roles={roles} />
      <Unread unread={report?.unread ?? unread} />
    </div>
  );
}
