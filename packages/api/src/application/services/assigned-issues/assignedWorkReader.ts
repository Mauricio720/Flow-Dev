import type { SessionPrincipal } from "../../../context";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import type { SourceRecord } from "../../database/dao/issueSourceDao";
import type { RepositoryAccessService } from "../projects/repositoryAccessService";
import { AssignedIssueError } from "./assignedIssueErrors";
import { translated } from "./assignedIssueTranslation";
import { decodeBoundCursor, encodeBoundCursor } from "./assignedIssueCursor";
import type { ActiveWorkFilter, ClaimStatus, SourceView } from "./assignedIssueContracts";
import { claimStatus } from "./claimResults";
import type { WorkAuthorization } from "./workAuthorization";
import { workProgressOf } from "./workStageRule";
import type { WorkMachineDao } from "../../database/dao/workMachineDao";
import { machineView } from "../machines/machineView";

type Deps = { repositories: RepositoryAccessService; claims: IssueClaimDao; authorization: WorkAuthorization; machines: Pick<WorkMachineDao, "find">; hostId: string; worktreeRemoved(taskId: string): Promise<boolean> };
type ActiveInput = { projectId: string; filter: ActiveWorkFilter; cursor?: string; limit: number };
type ActiveKey = { activityAt: string; id: string };
const UNCLAIMED_REASON = "claim_required";
const TIMESTAMP = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})(?:\.\d{1,6})?([+-])(\d{2})(?::(\d{2}))?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class AssignedWorkReader {
  constructor(private readonly deps: Deps) {}

  async claimStatus(actor: SessionPrincipal, scope: { projectId: string; taskId: string }): Promise<ClaimStatus> {
    const source = await this.deps.authorization.requireRead({ ...scope, actorId: actor.userId });
    const claim = await this.deps.claims.claimByTask(scope.projectId, scope.taskId);
    return claim ? claimStatus(claim) : { taskId: source.taskId, state: "unclaimed", operatorId: null, reason: null };
  }

  async byTask(actor: SessionPrincipal, scope: { projectId: string; taskId: string }) {
    const assessment = await this.deps.authorization.assess({ ...scope, actorId: actor.userId }, false);
    const status = assessment.claim ? claimStatus(assessment.claim) : { taskId: scope.taskId, state: "unclaimed" as const, operatorId: null, reason: null };
    const viewerCanOperate = assessment.reason === null;
    const [owner, removed] = await Promise.all([this.deps.machines.find(scope.taskId), this.deps.worktreeRemoved(scope.taskId)]);
    return { taskId: scope.taskId, projectId: scope.projectId, sourceSnapshotId: assessment.source.snapshot.id, source: sourceView(assessment.source), claim: status, viewerCanOperate, reason: displayReason(assessment.reason, status), sourceChanged: assessment.contentHash !== null && assessment.contentHash !== assessment.source.snapshot.contentHash, machine: machineView(owner, this.deps.hostId, viewerCanOperate, removed) };
  }

  async active(actor: SessionPrincipal, input: ActiveInput) {
    await translated(() => this.deps.repositories.personalContext(actor, input.projectId));
    const binding = { projectId: input.projectId, actorId: actor.userId, boardId: input.filter };
    const after = activeKey(decodeBoundCursor(input.cursor, binding));
    const page = await this.deps.claims.active({ projectId: input.projectId, operatorUserId: input.filter === "mine" ? actor.userId : null, limit: input.limit, after });
    const items = page.items.map(({ facts, ...item }) => ({ ...item, progress: workProgressOf(facts) }));
    return { items, nextCursor: page.lastKey ? encodeBoundCursor(binding, page.lastKey) : null };
  }
}

function sourceView(source: SourceRecord): SourceView {
  const { snapshot } = source;
  return { snapshotId: snapshot.id, revision: snapshot.revision, origin: source.origin, title: snapshot.title, contentHash: snapshot.contentHash, githubUpdatedAt: snapshot.githubUpdatedAt.toISOString(), issueNumber: source.issueNumber, issueUrl: source.issueUrl };
}

function displayReason(reason: string | null, status: ClaimStatus) {
  if (reason === "operator_required" && status.state !== "claimed") return UNCLAIMED_REASON;
  return reason;
}

function activeKey(value: unknown): ActiveKey | null {
  if (value === null) return null;
  const key = value as Partial<ActiveKey>;
  if (!key || typeof key.id !== "string" || !UUID.test(key.id) || typeof key.activityAt !== "string" || !validActivityAt(key.activityAt)) throw new AssignedIssueError("invalid_cursor");
  return { activityAt: key.activityAt, id: key.id };
}

function validActivityAt(value: string) {
  const match = TIMESTAMP.exec(value);
  if (!match || match[1]!.startsWith("0000") || Number(match[4]) > 15 || Number(match[5] ?? 0) > 59) return false;
  const date = new Date(`${match[1]}T${match[2]}Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 19) === `${match[1]}T${match[2]}`;
}
