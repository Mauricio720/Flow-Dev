import { useId } from "react";
import type { ExperienceReportV2, SourceFile } from "@flow-dev/api";
import { discardedText, MISSING_ROLE_TEXT, MISSING_ROLES_LABEL } from "../../comprehensionCopy";
import { LIMITS_LABEL, UNANSWERED_LABEL } from "../../limitsCopy";
import type { EvidenceLocation } from "../evidence/EvidenceUnit";
import { DiscardedModules } from "./DiscardedModules";
import { LimitGroup } from "./LimitGroup";
import { UncoveredItems } from "./UncoveredItems";
import { UnreadReferences } from "./UnreadReferences";

type Props = { report: ExperienceReportV2; roles: { id: string; label: string }[]; files: SourceFile[]; onViewSource: (location: EvidenceLocation) => void };

function ProfileAndReferences({ report, roles }: Pick<Props, "report" | "roles">) {
  return (
    <>
      {report.missingRoles.length ? (
        <LimitGroup label={MISSING_ROLES_LABEL}>
          {report.missingRoles.map((id) => <li key={id}><span className="font-medium text-ink">{roles.find((role) => role.id === id)?.label ?? id}</span>: {MISSING_ROLE_TEXT}</li>)}
        </LimitGroup>
      ) : null}
      <UnreadReferences unread={report.unread} />
    </>
  );
}

const hasLimits = (report: ExperienceReportV2) => report.discardedUnits > 0 || [report.discardedModules, report.uncovered, report.uncoveredRules, report.missingRoles, report.unread, report.unansweredQuestions].some((list) => list.length > 0);

function LimitGroups({ report, roles, files, onViewSource }: Props) {
  return (
    <>
      {report.discardedUnits ? <p className="text-sm font-medium text-ink">{discardedText(report.discardedUnits)}</p> : null}
      <DiscardedModules modules={report.discardedModules} />
      <UncoveredItems report={report} files={files} onViewSource={onViewSource} />
      <ProfileAndReferences report={report} roles={roles} />
      {report.unansweredQuestions.length ? <LimitGroup label={UNANSWERED_LABEL}>{report.unansweredQuestions.map((text, index) => <li key={index}>{text}</li>)}</LimitGroup> : null}
    </>
  );
}

export function ReadingLimits({ collapsed = false, ...props }: Props & { collapsed?: boolean }) {
  const headingId = useId();
  if (!hasLimits(props.report)) return null;
  const heading = <h2 id={headingId} className="text-[17px] font-semibold text-ink">{LIMITS_LABEL}</h2>;
  if (collapsed) {
    return (
      <details className="max-w-3xl">
        <summary className="cursor-pointer [&>h2]:inline">{heading}</summary>
        <div className="space-y-3 pt-3"><LimitGroups {...props} /></div>
      </details>
    );
  }
  return (
    <section aria-labelledby={headingId} className="max-w-3xl space-y-3">
      {heading}
      <LimitGroups {...props} />
    </section>
  );
}
