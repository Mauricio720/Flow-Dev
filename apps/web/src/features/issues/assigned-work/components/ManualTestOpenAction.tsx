"use client";

import type { ManualTestOpenState } from "../hooks/useManualTestOpen";
import type { ManualTestOpened, ManualTestPrepare } from "../manualTestContract";
import { MANUAL_TEST_OPENED_NO_URL, manualTestOpened } from "../manualTestCopy";
import { ManualTestSteps } from "./ManualTestSteps";

type Props = { prepare: ManualTestPrepare | null; openState: ManualTestOpenState };

const openedMessage = (opened: ManualTestOpened) => (opened.url ? manualTestOpened(opened.url) : MANUAL_TEST_OPENED_NO_URL);

function Outcome({ opened }: { opened: ManualTestOpened | null }) {
  if (!opened) return null;
  return (
    <div role="status" className="space-y-1 text-sm text-ink [overflow-wrap:anywhere]">
      <p>{openedMessage(opened)}</p>
      {opened.notices.map((notice) => <p key={notice} className="text-ink-2">{notice}</p>)}
    </div>
  );
}

export function ManualTestOpenAction({ prepare, openState }: Props) {
  const { opened } = openState;
  return (
    <div className="space-y-3">
      <ManualTestSteps steps={opened?.steps ?? prepare?.steps ?? []} />
      <Outcome opened={opened} />
    </div>
  );
}
