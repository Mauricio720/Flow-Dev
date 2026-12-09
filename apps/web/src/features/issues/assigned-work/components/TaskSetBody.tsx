import type { TaskDetail } from "../contract";
import type { ArtifactViewerState } from "../hooks/useArtifactViewer";
import type { TaskSetData } from "../taskSetContract";
import { isSetReadable } from "../taskSetModel";
import { ArtifactList } from "./ArtifactList";
import { ArtifactViewer } from "./ArtifactViewer";
import { TaskList } from "./TaskList";
import { TaskSetHeader } from "./TaskSetHeader";
import { TaskSetNotices } from "./TaskSetNotices";

type Props = { set: TaskSetData; detail: TaskDetail; viewer: ArtifactViewerState };

function folderArtifacts(detail: TaskDetail, folder: string) {
  const prefix = folder === "" ? "" : `${folder}/`;
  return detail.execution.artifacts.filter((artifact) => artifact.path.startsWith(prefix));
}

export function TaskSetBody({ set, detail, viewer }: Props) {
  const open = (artifactId: string) => void viewer.open(artifactId);
  if (!isSetReadable(set)) return <><TaskSetNotices set={set} /><ArtifactList artifacts={folderArtifacts(detail, set.folder)} openId={viewer.artifactId} onOpen={open} /><ArtifactViewer viewer={viewer} /></>;
  return (
    <>
      <TaskSetNotices set={set} />
      <div className="space-y-3">
        <TaskSetHeader set={set} onOverview={() => open(set.manifestArtifactId)} />
        <TaskList tasks={set.tasks} openId={viewer.artifactId} onOpen={open} />
        <ArtifactViewer viewer={viewer} />
      </div>
    </>
  );
}
