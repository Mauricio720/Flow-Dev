import type { Project } from "@/lib/projects/contract";
import { chatContext } from "../chat/chatContext";
import { MapChat, type MapChatProps } from "../chat/MapChat";
import type { MapWorkspaceState } from "../hooks/useMapWorkspace";
import type { MapView } from "../mapContract";
import { levelExists, levelTrail } from "../mapLevels";
import { mapNavigation } from "../mapNavigation";
import { activeEntities } from "../mapProjection";
import { EmptyMapStart } from "./EmptyMapStart";
import { MapInspector } from "./inspector/MapInspector";
import { LevelMissing } from "./LevelMissing";
import { MapActions } from "./MapActions";
import { MapBreadcrumb } from "./MapBreadcrumb";
import { MapCanvas } from "./MapCanvas";
import { MapFailure } from "./MapFailure";
import { MapPanels } from "./MapPanels";

type Props = { project: Project; isAdmin: boolean; map: MapView; workspace: MapWorkspaceState };

function ProjectReadingStart({ map, workspace }: Pick<Props, "map" | "workspace">) {
  const { chat, overlays } = workspace;
  const disabled = map.readOnlyReason !== null || chat.busy || !chat.chat || chat.chat.active !== null;
  function build() {
    overlays.adjust.onOpenChange(true);
    void chat.startReading();
  }
  return <EmptyMapStart disabled={disabled} onBuild={build} />;
}

export function MapWorkspace({ project, isAdmin, map, workspace }: Props) {
  const { levelId, selected, select, moves, view, chat, overlays } = workspace;
  const { open, goTo, openItem } = mapNavigation(map, workspace);
  const chatProps: MapChatProps = { projectId: project.id, chat, map, draft: workspace.draft, onDraft: workspace.setDraft, context: chatContext(map, levelId, selected), onOpenItem: openItem, onMapChanged: () => void view.reload() };
  const start = activeEntities(map).size ? undefined : <ProjectReadingStart map={map} workspace={workspace} />;
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      {view.failure ? <MapFailure stale onRetry={() => void view.reload()} /> : null}
      <div className="border-b border-line px-4 py-2">
        <MapBreadcrumb projectId={project.id} trail={levelTrail(map, levelId)} onOpen={open} />
      </div>
      {map.readOnlyReason ? <p role="status" className="border-b border-line bg-state-attention-wash px-4 py-2 text-sm text-state-attention-ink">{map.readOnlyReason}</p> : null}
      <div className="relative flex min-h-0 flex-1">
        <div className="relative flex min-h-0 min-w-0 flex-1">
          {levelExists(map, levelId) ? <MapCanvas map={map} levelId={levelId} selected={selected} actions={{ openLevel: open, goTo, select }} moves={moves} start={start} /> : <LevelMissing projectId={project.id} onOpen={open} />}
          <MapActions project={project} isAdmin={isAdmin} workspace={workspace} chatProps={chatProps} />
        </div>
        <MapPanels drawer={overlays.drawer} chatPanel={overlays.chatPanel} content={{ inspector: <MapInspector projectId={project.id} map={map} selected={selected} onSelect={select} />, chat: <MapChat {...chatProps} /> }} />
      </div>
      <p aria-live="polite" role="log" className="sr-only">{chat.announced}</p>
    </main>
  );
}
