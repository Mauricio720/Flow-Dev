import { MANUAL_TEST_HOW_HEADING, MANUAL_TEST_PREPARE_HEADING, MANUAL_TEST_WHAT_HEADING } from "../manualTestCopy";
import type { ManualTestOpenState } from "../hooks/useManualTestOpen";
import type { ManualTestReady } from "../manualTestContract";
import { reportSections } from "../manualTestSections";
import { ManualTestSection } from "./ManualTestMarkdown";
import { ManualTestOpenAction } from "./ManualTestOpenAction";

type Props = { ready: ManualTestReady; openState: ManualTestOpenState };

export function ManualTestLocal({ ready, openState }: Props) {
  const sections = reportSections(ready.content);
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h3 className="text-base font-semibold text-ink">{MANUAL_TEST_PREPARE_HEADING}</h3>
        <ManualTestOpenAction prepare={ready.prepare} openState={openState} />
      </section>
      <ManualTestSection title={MANUAL_TEST_WHAT_HEADING} body={sections.get(MANUAL_TEST_WHAT_HEADING)} />
      <ManualTestSection title={MANUAL_TEST_HOW_HEADING} body={sections.get(MANUAL_TEST_HOW_HEADING)} />
    </div>
  );
}
