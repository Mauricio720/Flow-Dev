import type { MapProposalRecord, MapReconciliationDao } from "../../database/dao/mapReconciliationDao";
import { randomUUID } from "node:crypto";
import type { MapReconciliationLog } from "./mapReconciliationLog";
import type { MapProposalDecision } from "./decisionRules";
import { decisionProblem, REMOVAL_CHANGED_PROBLEM } from "./decisionRules";
import type { Operation } from "../../application-map/mapOperations";
import type { RemovalList } from "../../application-map/removalSet";

export class MapReconciliationError extends Error {
  constructor(readonly code: "map_decision_conflict" | "map_decision_invalid" | "operation_active" | "map_reconciliation_incomplete" | "map_proposal_outdated", message: string) { super(message); this.name = "MapReconciliationError"; }
}

export class MapReconciliationService {
  constructor(private readonly decisions: Pick<MapReconciliationDao, "read" | "readLatest" | "decideProposal" | "createRun" | "conclude" | "restartOutdated">, private readonly now: () => Date = () => new Date(), private readonly log?: MapReconciliationLog, private readonly removalOf?: (input: { taskId: string; projectId: string; operations: Operation[] }) => Promise<RemovalList | null>) {}
  get(input: { taskId: string; projectId: string; codeTree: string | null }) { return input.codeTree === null ? this.decisions.readLatest(input) : this.decisions.read({ ...input, codeTree: input.codeTree }); }
  async decide(input: { taskId: string; projectId: string; codeTree: string; linkId: string; version: number; decision: MapProposalDecision; reason?: string | null; listHash?: string | null; actorId: string }) {
    const record = await this.decisions.read({ taskId: input.taskId, projectId: input.projectId, codeTree: input.codeTree });
    const proposal = record?.proposals.find((item) => item.linkId === input.linkId);
    if (!record || !proposal || proposal.version !== input.version) throw conflict();
    if (proposal.settledAt) throw settled();
    if (isTargetActive(record?.run, input.linkId)) throw new MapReconciliationError("operation_active", "A proposta deste alvo ainda está sendo atualizada.");
    const removal = input.decision === "accepted" ? await this.removalFor(input, proposal) : null;
    const problem = decisionProblem({ decision: input.decision, reason: input.reason ?? null, proposalOutcome: proposal.outcome, removal, listHash: input.listHash ?? null });
    if (problem) throw new MapReconciliationError(problem === REMOVAL_CHANGED_PROBLEM ? "map_decision_conflict" : "map_decision_invalid", problem);
    const updated = await this.decisions.decideProposal({ taskId: input.taskId, projectId: input.projectId, reconciliationId: record.reconciliation.id, linkId: input.linkId, version: input.version, decision: input.decision, reason: input.reason ?? null, listHash: input.listHash ?? null, actorId: input.actorId, at: this.now(), removal });
    if (!updated) throw conflict();
    return updated;
  }
  private async removalFor(input: { taskId: string; projectId: string }, proposal: MapProposalRecord) {
    if (!this.removalOf) return proposal.removal;
    const list = await this.removalOf({ taskId: input.taskId, projectId: input.projectId, operations: proposal.operations });
    return list && (proposal.outcome === "removed" || list.items.length) ? list : null;
  }
  async adjust(input: { taskId: string; projectId: string; codeTree: string; linkId: string; version: number; request: string; requestKey: string; hostId: string; actorId: string; agent: string; model: string; effort: string | null }) {
    const requestLength = Array.from(input.request.trim()).length;
    if (requestLength < 1 || requestLength > 2000) throw new MapReconciliationError("map_decision_invalid", "O pedido de ajuste deve ter de 1 a 2.000 caracteres.");
    const record = await this.decisions.read({ taskId: input.taskId, projectId: input.projectId, codeTree: input.codeTree });
    if (record?.run?.requestKey === input.requestKey) return record.run;
    if (record?.run?.state === "queued" || record?.run?.state === "generating") throw new MapReconciliationError("operation_active", "Já existe uma sessão de proposta ativa.");
    const proposal = record?.proposals.find((item) => item.linkId === input.linkId);
    if (!proposal || proposal.version !== input.version) throw conflict();
    if (proposal.settledAt) throw settled();
    const run = await this.decisions.createRun({ reconciliationId: record!.reconciliation.id, linkIds: [input.linkId], request: input.request.trim(), requestKey: input.requestKey, requestedBy: input.actorId, hostId: input.hostId, agent: input.agent, model: input.model, effort: input.effort });
    if (!run) throw new MapReconciliationError("operation_active", "Este pedido de ajuste já foi recebido.");
    return run;
  }
  async retry(input: { taskId: string; projectId: string; codeTree: string; requestKey: string; actorId: string; hostId: string }) {
    const record = await this.decisions.read({ taskId: input.taskId, projectId: input.projectId, codeTree: input.codeTree });
    if (record?.run?.requestKey === input.requestKey) return record.run;
    const failed = record?.run;
    if (failed?.state === "queued" || failed?.state === "generating") throw new MapReconciliationError("operation_active", "Já existe uma sessão de proposta ativa.");
    if (!record || !failed || failed.state !== "failed") throw conflict();
    const run = await this.decisions.createRun({ reconciliationId: record.reconciliation.id, linkIds: failed.linkIds, request: failed.request, requestKey: input.requestKey, requestedBy: input.actorId, hostId: input.hostId, agent: failed.agent, model: failed.model, effort: failed.effort });
    if (!run) throw new MapReconciliationError("operation_active", "Este pedido de nova tentativa já foi recebido.");
    return run;
  }
  async conclude(input: { taskId: string; projectId: string; codeTree: string; version: number; actorId: string; hostId: string }) {
    const record = await this.decisions.read({ taskId: input.taskId, projectId: input.projectId, codeTree: input.codeTree });
    if (!record) throw new MapReconciliationError("map_reconciliation_incomplete", "A reconciliação ou o código aprovado mudou.");
    let result;
    try { result = await this.decisions.conclude({ taskId: input.taskId, projectId: input.projectId, reconciliationId: record.reconciliation.id, version: input.version, actorId: input.actorId, currentCodeTree: input.codeTree, at: this.now() }); }
    catch (error) {
      const linkIds = outdatedLinkIds(error);
      if (linkIds.length && record.run) await this.decisions.restartOutdated({ reconciliationId: record.reconciliation.id, linkIds, requestKey: randomUUID(), requestedBy: input.actorId, hostId: input.hostId, agent: record.run.agent, model: record.run.model, effort: record.run.effort });
      throw error;
    }
    this.log?.concluded({ taskId: input.taskId, actorId: input.actorId, result });
    return result;
  }
}

function outdatedLinkIds(error: unknown) {
  if (!(error instanceof Error) || !("code" in error) || error.code !== "map_proposal_outdated" || !("linkIds" in error)) return [];
  return Array.isArray(error.linkIds) ? error.linkIds.filter((id): id is string => typeof id === "string") : [];
}

function settled() { return new MapReconciliationError("map_decision_conflict", "Esta decisão já foi gravada no mapa."); }

function conflict() { return new MapReconciliationError("map_decision_conflict", "A proposta mudou. Atualize o mapa e tente novamente."); }

function isTargetActive(run: { state: string; linkIds: string[] | null } | null | undefined, linkId: string) {
  return (run?.state === "queued" || run?.state === "generating") && (!run.linkIds || run.linkIds.includes(linkId));
}
