import "server-only";
import { redirect } from "next/navigation";
import { expiredSessionPath } from "@/lib/navigation/projectRoutes";
import { accessProblem, taskFailure } from "@/lib/tasks/taskFailure";
import { getServerCaller } from "@/lib/trpc/server";
import type { MapLoad } from "../mapContract";

export async function loadMap(projectId: string, returnPath: string): Promise<MapLoad> {
  try {
    const caller = await getServerCaller();
    return { kind: "loaded", view: await caller.applicationMap.view({ projectId }) };
  } catch (error) {
    if (accessProblem(taskFailure(error)) === "session") redirect(expiredSessionPath(returnPath));
    return { kind: "failed" };
  }
}
