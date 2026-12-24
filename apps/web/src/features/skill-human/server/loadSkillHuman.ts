import "server-only";
import { redirect } from "next/navigation";
import { expiredSessionPath } from "@/lib/navigation/projectRoutes";
import { accessProblem, taskFailure } from "@/lib/tasks/taskFailure";
import { getServerCaller } from "@/lib/trpc/server";
import type { CatalogLoad } from "../skillHumanContract";

export async function loadSkillHuman(projectId: string, returnPath: string): Promise<CatalogLoad> {
  try {
    const caller = await getServerCaller();
    return { kind: "loaded", catalog: await caller.skillHuman.catalog({ projectId }) };
  } catch (error) {
    if (accessProblem(taskFailure(error)) === "session") redirect(expiredSessionPath(returnPath));
    return { kind: "failed" };
  }
}
