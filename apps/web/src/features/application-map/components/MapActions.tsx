"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { projectMapLevelPath, projectMapPath } from "@/lib/navigation/projectRoutes";
import type { Project } from "@/lib/projects/contract";
import { AdjustDialog } from "../adjust/AdjustDialog";
import { IssuePanel } from "../adjust/IssuePanel";
import { issueOrigin } from "../adjust/issueOrigin";
import { issueText } from "../adjust/issueText";
import type { MapChatProps } from "../chat/MapChat";
import type { MapWorkspaceState } from "../hooks/useMapWorkspace";
import { MINIMIZE_CHAT, OPEN_CHAT } from "../mapCopy";

type Props = { project: Project; isAdmin: boolean; workspace: MapWorkspaceState; chatProps: MapChatProps };

export function MapActions({ project, isAdmin, workspace, chatProps }: Props) {
  const adjustButton = useRef<HTMLButtonElement>(null);
  const { overlays, selected, draft, setDraft } = workspace;
  const { chatPanel, adjust, issue } = overlays;
  const { levelId } = chatProps.context;
  const createIssue = () => issue.open({ text: issueText({ map: chatProps.map, levelId, selected, draft }), origin: issueOrigin(chatProps.map, selected) });
  const returnPath = levelId ? projectMapLevelPath(project.id, levelId) : projectMapPath(project.id);
  return (
    <div className="absolute top-3 right-3 z-10 flex gap-2">
      <AdjustDialog {...chatProps} panel={adjust} triggerRef={adjustButton} onCreateIssue={isAdmin ? createIssue : null} />
      <Button type="button" size="sm" variant="outline" aria-expanded={chatPanel.open} className="shadow-raised" onClick={() => chatPanel.onOpenChange(!chatPanel.open)}>{chatPanel.open ? MINIMIZE_CHAT : OPEN_CHAT}</Button>
      <IssuePanel project={project} start={issue.start} returnPath={returnPath} returnFocus={adjustButton} onClose={issue.close} onStarted={() => setDraft("")} />
    </div>
  );
}
