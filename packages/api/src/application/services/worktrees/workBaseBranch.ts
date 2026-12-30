import type { BaseIntegrationDao } from "../../database/dao/baseIntegrationDao";
import type { BranchOriginReader } from "../../worktrees/branchOrigin";

const INTEGRATED_RESULTS: readonly string[] = ["integrated", "current", "resolved"];

export async function chosenBaseBranch(input: { origins: BranchOriginReader; integrations: Pick<BaseIntegrationDao, "latest">; checkoutRoot: string; branch: string; taskId: string }) {
  const { origins, integrations, checkoutRoot, branch, taskId } = input;
  const fallback = await origins.defaultBase({ checkoutRoot, branch });
  const [publication, start, regression] = await Promise.all([
    integrations.latest({ taskId, moment: "publication" }), integrations.latest({ taskId, moment: "start" }), integrations.latest({ taskId, moment: "regression" }),
  ]);
  const lastIntegration = [start, regression].filter((record) => record && INTEGRATED_RESULTS.includes(record.result)).sort((first, second) => second!.createdAt.getTime() - first!.createdAt.getTime())[0];
  return publication?.result === "conflict" && (!lastIntegration || publication.createdAt > lastIntegration.createdAt) ? publication.baseBranch : fallback;
}
