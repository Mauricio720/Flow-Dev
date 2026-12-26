import type { ReactNode } from "react";
import type { TerminalScope } from "../terminalContract";
import { DocumentReading } from "./DocumentReading";

type Props = { scope: TerminalScope; reportVersionId: string | null; children: ReactNode };

export function RoundDocument({ scope, reportVersionId, children }: Props) {
  if (!reportVersionId) return children;
  return <DocumentReading projectId={scope.projectId} document={{ kind: "report", taskId: scope.taskId, id: reportVersionId }} version={reportVersionId}>{children}</DocumentReading>;
}
