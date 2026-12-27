"use client";

import type { ReactNode } from "react";
import type { Project } from "@/lib/projects/contract";
import { useProjectConnection } from "../projectConnection";
import { hasConnectionAction } from "./ConnectionActions";
import { RepositoryPanel } from "./RepositoryPanel";

type Props = { project: Project; children: ReactNode };

export function OverviewBlocks({ project, children }: Props) {
  const { kind } = useProjectConnection();
  const needsAction = hasConnectionAction(kind);
  return (
    <div className="mt-8 flex flex-col gap-6">
      {needsAction && <RepositoryPanel project={project} />}
      {children}
      {!needsAction && <RepositoryPanel project={project} />}
    </div>
  );
}
