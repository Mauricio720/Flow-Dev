"use client";

import Link from "next/link";
import { BranchIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { Project } from "@/lib/projects/contract";
import { projectWorkPath, projectWorkTaskPath } from "@/lib/navigation/projectRoutes";
import type { WorkDetailLoad, WorkSnapshot } from "../contract";
import { useWorkDetail } from "../hooks/useWorkDetail";
import { WorkMapLinksContext, useWorkMapLinks } from "../hooks/useWorkMapLinks";
import { workElsewhere } from "../machineModel";
import { OperatorStages } from "./OperatorStages";
import { WorkAccessNotice } from "./WorkAccessNotice";
import { WorkAccountsScope } from "./WorkAccountsScope";
import { WorkHeader } from "./WorkHeader";
import { WorkMachineNotice } from "./WorkMachineNotice";
import { WorkMapNotice } from "./WorkMapNotice";
import { SourceChangedNotice } from "./WorkNotices";

type Props = { project: Project; initial: WorkDetailLoad };

function canOperate(snapshot: WorkSnapshot | null) {
  if (!snapshot || workElsewhere(snapshot.view.machine)) return false;
  return snapshot.view.viewerCanOperate && snapshot.view.claim.state === "claimed";
}

export function WorkDetail({ project, initial }: Props) {
  const work = useWorkDetail({ projectId: project.id, taskId: initial.taskId }, initial.work);
  const { snapshot, failure } = work;
  const mapLinks = useWorkMapLinks(project.id, initial.taskId);
  const returnPath = projectWorkTaskPath(project.id, initial.taskId);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link href={projectWorkPath(project.id)}><BranchIcon />Voltar para Trabalho atribuído</Link>
        </Button>
        {failure && <WorkAccessNotice projectId={project.id} failure={failure} returnPath={returnPath} onRetry={() => void work.refresh()} />}
        {snapshot && <WorkHeader snapshot={snapshot} />}
        {snapshot?.view.sourceChanged && <SourceChangedNotice />}
        {snapshot && <WorkMapNotice projectId={project.id} snapshot={snapshot} links={mapLinks} />}
        {snapshot && <WorkMachineNotice machine={snapshot.view.machine} scope={{ projectId: project.id, taskId: initial.taskId }} refresh={work.refresh} />}
        <WorkAccountsScope taskId={initial.taskId} operate={canOperate(snapshot)}>
          <WorkMapLinksContext.Provider value={mapLinks}>
            {snapshot && <OperatorStages project={project} snapshot={snapshot} refresh={work.refresh} onFailure={work.report} />}
          </WorkMapLinksContext.Provider>
        </WorkAccountsScope>
      </div>
    </main>
  );
}
