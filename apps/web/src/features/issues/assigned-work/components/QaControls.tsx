"use client";

import type { TaskDetail } from "../contract";
import type { QaTab } from "../hooks/useQaTab";
import { useStartedQaDialog } from "../hooks/useStartedQaDialog";
import type { QaGetView } from "../qaContract";
import { qaCanStart } from "../qaModel";
import type { AgentOption } from "../terminalContract";
import { QaActions } from "./QaActions";
import { QaCycleStatus } from "./QaCycleStatus";
import { QaSessionButton } from "./QaSessionButton";
import { QaStartForm } from "./QaStartForm";

type Props = { detail: TaskDetail; view: QaGetView; agents: AgentOption[]; reader: boolean; stage: Pick<QaTab, "start" | "request">; refresh: () => Promise<void> };

export function QaControls({ detail, view, agents, reader, stage, refresh }: Props) {
  const cycle = view.cycle;
  const start = useStartedQaDialog(stage.start, cycle?.sessions.qa ?? null);
  return (
    <div className="space-y-6">
      <QaCycleStatus cycle={cycle} reader={reader} />
      {cycle ? <QaSessionButton detail={detail} cycle={cycle} onMissing={refresh} /> : null}
      {cycle && !reader ? <QaActions cycle={cycle} agents={agents} request={stage.request} /> : null}
      {!reader && qaCanStart(cycle) ? <QaStartForm key={cycle?.id ?? "none"} view={view} agents={agents} onStart={start} /> : null}
    </div>
  );
}
