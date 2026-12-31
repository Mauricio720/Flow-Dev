import type { MouseEvent, ReactNode } from "react";
import { projectMapLevelPath, projectMapPath } from "@/lib/navigation/projectRoutes";

type Props = { projectId: string; levelId: string | null; onOpen: (levelId: string | null) => void; className?: string; children: ReactNode };

export function LevelLink({ projectId, levelId, onOpen, className, children }: Props) {
  const href = levelId ? projectMapLevelPath(projectId, levelId) : projectMapPath(projectId);
  function follow(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(levelId);
  }
  return <a href={href} onClick={follow} className={className}>{children}</a>;
}
