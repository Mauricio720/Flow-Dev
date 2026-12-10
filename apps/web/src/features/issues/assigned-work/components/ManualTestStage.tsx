import type { ReactNode } from "react";
import { MANUAL_TEST_LOCAL_LABEL, MANUAL_TEST_PRODUCTION_LABEL, MANUAL_TEST_STAGE_LABEL, MANUAL_TEST_SUB_TABS_LABEL } from "../manualTestCopy";
import type { ManualTestOpenState } from "../hooks/useManualTestOpen";
import type { ManualTestView } from "../manualTestContract";
import { manualTestNotice } from "../manualTestModel";
import type { StageSubTabsConfig } from "../stageBarContract";
import { ManualTestLocal } from "./ManualTestLocal";
import { ManualTestProduction } from "./ManualTestProduction";

type Props = { view: ManualTestView; openState: ManualTestOpenState };

export const MANUAL_TEST_LOCAL_SUB_TAB_ID = "local";
export const MANUAL_TEST_PRODUCTION_SUB_TAB_ID = "production";

function Panel({ view, children }: { view: ManualTestView; children: ReactNode }) {
  const notice = manualTestNotice(view);
  return (
    <section aria-label={MANUAL_TEST_STAGE_LABEL} className="space-y-8">
      {notice ? <p role="status" className="text-sm text-ink [overflow-wrap:anywhere]">{notice}</p> : null}
      {view.ready ? children : null}
    </section>
  );
}

export function manualTestSubTabs({ view, openState }: Props): StageSubTabsConfig {
  const ready = view.ready;
  return {
    label: MANUAL_TEST_SUB_TABS_LABEL,
    flowId: MANUAL_TEST_LOCAL_SUB_TAB_ID,
    items: [
      { id: MANUAL_TEST_LOCAL_SUB_TAB_ID, label: MANUAL_TEST_LOCAL_LABEL, panel: <Panel view={view}>{ready ? <ManualTestLocal ready={ready} openState={openState} /> : null}</Panel> },
      { id: MANUAL_TEST_PRODUCTION_SUB_TAB_ID, label: MANUAL_TEST_PRODUCTION_LABEL, panel: <Panel view={view}>{ready ? <ManualTestProduction ready={ready} /> : null}</Panel> },
    ],
  };
}
