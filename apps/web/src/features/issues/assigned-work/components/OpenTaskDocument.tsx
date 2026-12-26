import { PLAN_NOTICE, UNREADABLE_PLAN_NOTICE } from "../documentReadingCopy";
import type { ExecutionArtifact } from "../executionContract";
import type { ArtifactViewerState } from "../hooks/useArtifactViewer";
import { openedDocument, openedVersion } from "../taskDocumentModel";
import type { TaskSetData } from "../taskSetContract";
import { isSetReadable } from "../taskSetModel";
import type { TerminalScope } from "../terminalContract";
import { ArtifactViewer } from "./ArtifactViewer";
import { DocumentReading } from "./DocumentReading";

type Props = { scope: TerminalScope; set: TaskSetData; artifacts: ExecutionArtifact[]; viewer: ArtifactViewerState };

export function OpenTaskDocument({ scope, set, artifacts, viewer }: Props) {
  const { artifactId } = viewer;
  if (!artifactId) return null;
  const document = openedDocument({ taskId: scope.taskId, set, artifacts, artifactId });
  if (!document) return <ArtifactViewer viewer={viewer} />;
  return (
    <DocumentReading projectId={scope.projectId} document={document} version={openedVersion({ set, artifacts, artifactId })} notice={isSetReadable(set) ? PLAN_NOTICE : UNREADABLE_PLAN_NOTICE} onClose={viewer.close}>
      <ArtifactViewer viewer={viewer} closable={false} />
    </DocumentReading>
  );
}
