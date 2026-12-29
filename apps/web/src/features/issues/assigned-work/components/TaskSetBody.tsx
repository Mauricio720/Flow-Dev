import { useRef } from "react";
import type { TaskDetail } from "../contract";
import type { ArtifactViewerState } from "../hooks/useArtifactViewer";
import type { TaskSetData } from "../taskSetContract";
import { documentTitle, isSetReadable } from "../taskSetModel";
import type { TerminalScope } from "../terminalContract";
import { ArtifactList } from "./ArtifactList";
import { OpenTaskDocument } from "./OpenTaskDocument";
import { TaskDocumentDialog } from "./TaskDocumentDialog";
import { TaskSetNotices } from "./TaskSetNotices";
import { TasksWorkspace, type PlanSource } from "./TasksWorkspace";

type Props = { scope: TerminalScope; set: TaskSetData; detail: TaskDetail; viewer: ArtifactViewerState; plan?: PlanSource };

function folderArtifacts(detail: TaskDetail, folder: string) {
  const prefix = folder === "" ? "" : `${folder}/`;
  return detail.execution.artifacts.filter((artifact) => artifact.path.startsWith(prefix));
}

export function TaskSetBody({ scope, set, detail, viewer, plan }: Props) {
  const trigger = useRef<HTMLButtonElement | null>(null);
  const { artifacts } = detail.execution;
  const open = (artifactId: string) => {
    trigger.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    void viewer.open(artifactId);
  };
  return (
    <>
      <TaskSetNotices set={set} />
      {isSetReadable(set) ? <TasksWorkspace detail={detail} set={set} plan={plan} onOpen={open} /> : <ArtifactList artifacts={folderArtifacts(detail, set.folder)} openId={viewer.artifactId} onOpen={open} />}
      {viewer.artifactId ? (
        <TaskDocumentDialog title={documentTitle({ set, artifacts, artifactId: viewer.artifactId })} trigger={trigger} onClose={viewer.close}>
          <OpenTaskDocument scope={scope} set={set} artifacts={artifacts} viewer={viewer} />
        </TaskDocumentDialog>
      ) : null}
    </>
  );
}
