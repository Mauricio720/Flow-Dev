"use client";

import { useState } from "react";
import { projectTaskPath } from "@/lib/navigation/projectRoutes";
import type { Project } from "@/lib/projects/contract";
import { ACCESS_LOCK_COPY, accessProblem } from "@/lib/tasks/taskFailure";
import type { TaskFailure, TaskReceipt, WorkspaceLoad } from "../contract";
import type { MapOriginInput } from "../hooks/actionContext";
import { useRevokedRedirect } from "../hooks/useRevokedRedirect";
import { useStatusAnnouncement } from "../hooks/useStatusAnnouncement";
import { useTaskWorkspace } from "../hooks/useTaskWorkspace";
import { TaskStage } from "./TaskStage";
import { AccessNotice } from "./WorkspaceNotices";

const NEW_CONVERSATION: WorkspaceLoad = { taskId: null, history: { kind: "ready", page: { items: [], nextCursor: null } }, task: { kind: "none" } };
type Props = { project: Project; initialText: string; returnPath: string; onStarted: () => void; mapOrigin?: MapOriginInput };

export function IssueConversation({ project, initialText, returnPath, onStarted, mapOrigin }: Props) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [text, setText] = useState(initialText);
  const [reported, setReported] = useState<TaskFailure | null>(null);
  const workspace = useTaskWorkspace({ projectId: project.id, taskId, initial: NEW_CONVERSATION, paused: reported !== null });
  const announcement = useStatusAnnouncement(workspace.scope, workspace.snapshot?.detail.task.status ?? null);
  const problem = accessProblem(reported) ?? accessProblem(workspace.failure);
  useRevokedRedirect(problem === "revoked");
  async function onAccepted(receipt: TaskReceipt) {
    if (receipt.taskId === taskId) return workspace.refresh();
    if (taskId !== null) return;
    setText("");
    setTaskId(receipt.taskId);
    onStarted();
  }
  const startOver = () => setTaskId(null);
  const onFailure = (failure: TaskFailure) => { if (accessProblem(failure)) setReported(failure); };
  const controls = { onAccepted, onFailure, onNewIntent: startOver, refresh: workspace.refresh, loadMoreMessages: workspace.loadMoreMessages };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <p role="status" aria-label="Estado da tarefa" className="sr-only">{announcement}</p>
      <AccessNotice problem={problem} returnPath={taskId ? projectTaskPath(project.id, taskId) : returnPath} />
      {problem !== "revoked" && <TaskStage project={project} taskId={taskId} workspace={workspace} lock={problem ? ACCESS_LOCK_COPY[problem] : null} grid={false} canAuthor controls={controls} onDeleted={startOver} initialText={text} mapOrigin={mapOrigin} />}
    </div>
  );
}
