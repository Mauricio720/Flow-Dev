import { chatContext } from "../chat/chatContext";
import { MapChat } from "../chat/MapChat";
import type { MapWorkspaceState } from "../hooks/useMapWorkspace";
import type { MapView } from "../mapContract";
import { levelExists, levelTrail } from "../mapLevels";
import { mapNavigation } from "../mapNavigation";
import { MapInspector } from "./inspector/MapInspector";
import { LevelMissing } from "./LevelMissing";
import { MapBreadcrumb } from "./MapBreadcrumb";
import { MapCanvas } from "./MapCanvas";
import { MapFailure } from "./MapFailure";
import { MapPanels } from "./MapPanels";

type Props = { projectId: string; map: MapView; workspace: MapWorkspaceState };

export function MapWorkspace({ projectId, map, workspace }: Props) {
  const { levelId, selected, select, moves, view, chat } = workspace;
  const { open, goTo, openItem } = mapNavigation(map, workspace);
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      {view.failure ? <MapFailure stale onRetry={() => void view.reload()} /> : null}
      <div className="border-b border-line px-4 py-2">
        <MapBreadcrumb projectId={projectId} trail={levelTrail(map, levelId)} onOpen={open} />
      </div>
      {map.readOnlyReason ? <p role="status" className="border-b border-line bg-state-attention-wash px-4 py-2 text-sm text-state-attention-ink">{map.readOnlyReason}</p> : null}
      <div className="relative flex min-h-0 flex-1">
        <div className="flex min-h-0 min-w-0 flex-1">
          {levelExists(map, levelId) ? <MapCanvas map={map} levelId={levelId} selected={selected} actions={{ openLevel: open, goTo, select }} moves={moves} /> : <LevelMissing projectId={projectId} onOpen={open} />}
        </div>
        <MapPanels drawer={workspace.drawer} content={{
          inspector: <MapInspector projectId={projectId} map={map} selected={selected} onSelect={select} />,
          chat: <MapChat projectId={projectId} chat={chat} map={map} draft={workspace.draft} onDraft={workspace.setDraft} context={chatContext(map, levelId, selected)} onOpenItem={openItem} onMapChanged={() => void view.reload()} />,
        }} />
      </div>
      <p aria-live="polite" role="log" className="sr-only">{chat.announced}</p>
    </main>
  );
}
