import { MANUAL_TEST_PRODUCTION_PARTS, MANUAL_TEST_PRODUCTION_SECTION } from "../manualTestCopy";
import type { ManualTestReady } from "../manualTestContract";
import { reportParts, reportSections } from "../manualTestSections";
import { ManualTestSection } from "./ManualTestMarkdown";

type Props = { ready: ManualTestReady };

export function ManualTestProduction({ ready }: Props) {
  const parts = reportParts(reportSections(ready.content).get(MANUAL_TEST_PRODUCTION_SECTION) ?? "");
  return (
    <div className="space-y-8">
      {MANUAL_TEST_PRODUCTION_PARTS.map((part) => <ManualTestSection key={part} title={part} body={parts.get(part)} />)}
    </div>
  );
}
