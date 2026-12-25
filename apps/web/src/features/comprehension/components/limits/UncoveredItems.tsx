import type { ExperienceReportV2, SourceFile } from "@flow-dev/api";
import { UNCOVERED_LABEL } from "../../comprehensionCopy";
import { UNCOVERED_RULES_LABEL } from "../../limitsCopy";
import type { EvidenceLocation } from "../evidence/EvidenceUnit";
import { LimitGroup } from "./LimitGroup";

type Props = { report: ExperienceReportV2; files: SourceFile[]; onViewSource: (location: EvidenceLocation) => void };

function SourceLink({ location, text, onViewSource }: { location: EvidenceLocation; text: string; onViewSource: Props["onViewSource"] }) {
  return (
    <li>
      <button type="button" className="text-left text-ink underline [overflow-wrap:anywhere]" onClick={() => onViewSource(location)}>{text}</button>
      <span className="ml-2 font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{location.path}</span>
    </li>
  );
}

export function UncoveredItems({ report, files, onViewSource }: Props) {
  const ruleText = (rule: EvidenceLocation) => files.find((file) => file.path === rule.path)?.text.slice(rule.start, rule.end) || rule.path;
  return (
    <>
      {report.uncovered.length ? (
        <LimitGroup label={UNCOVERED_LABEL}>
          {report.uncovered.map(({ heading, path, start, end }) => <SourceLink key={`${path}-${start}`} location={{ path, start, end }} text={heading} onViewSource={onViewSource} />)}
        </LimitGroup>
      ) : null}
      {report.uncoveredRules.length ? (
        <LimitGroup label={UNCOVERED_RULES_LABEL}>
          {report.uncoveredRules.map((rule) => <SourceLink key={`${rule.path}-${rule.start}`} location={rule} text={ruleText(rule)} onViewSource={onViewSource} />)}
        </LimitGroup>
      ) : null}
    </>
  );
}
