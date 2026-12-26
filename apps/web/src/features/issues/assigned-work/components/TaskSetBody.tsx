import type { TaskDetail } from "../contract";
import type { ArtifactViewerState } from "../hooks/useArtifactViewer";
import type { TaskSetData } from "../taskSetContract";
import { isSetReadable } from "../taskSetModel";
import type { TerminalScope } from "../terminalContract";
import { ArtifactList } from "./ArtifactList";
import { OpenTaskDocument } from "./OpenTaskDocument";
import { TaskList } from "./TaskList";
import { TaskSetHeader } from "./TaskSetHeader";
import { TaskSetNotices } from "./TaskSetNotices";

type Props = { scope: TerminalScope; set: TaskSetData; detail: TaskDetail; viewer: ArtifactViewerState };

function folderArtifacts(detail: TaskDetail, folder: string) {
  const prefix = folder === "" ? "" : `${folder}/`;
  return detail.execution.artifacts.filter((artifact) => artifact.path.startsWith(prefix));
}

export function TaskSetBody({ scope, set, detail, viewer }: Props) {
  const readable = isSetReadable(set);
  const open = (artifactId: string) => void viewer.open(artifactId);
  return (
    <>
      <TaskSetNotices set={set} />
      <div className={readable ? "space-y-3" : "space-y-10"}>
        {readable ? <TaskSetHeader set={set} onOverview={() => open(set.manifestArtifactId)} /> : null}
        {readable ? <TaskList tasks={set.tasks} openId={viewer.artifactId} onOpen={open} /> : <ArtifactList artifacts={folderArtifacts(detail, set.folder)} openId={viewer.artifactId} onOpen={open} />}
        <OpenTaskDocument scope={scope} set={set} artifacts={detail.execution.artifacts} viewer={viewer} />
      </div>
    </>
  );
}
