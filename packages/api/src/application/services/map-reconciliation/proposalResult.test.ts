import { describe, expect, it } from "vitest";
import type { Operation } from "../../application-map/mapOperations";
import { scopeProposals, type ProposalTarget } from "./proposalScope";
import { report, world } from "./proposalScopeFixtures";

const link: ProposalTarget = { alias: "t3", kind: "connection", id: "connection-1", linkId: "link-3", operation: "change", intent: "Ajustar" };
const removal: Operation = { op: "remove", target: "t3" };
const protocol = (value: string | null): Operation => ({ op: "update_connection", target: "t3", set: { protocol: value, type: "writes" }, clear: [] });

type Outcome = "created" | "changed" | "removed";

function scope(targets: ProposalTarget[], outcome: Outcome, operations: Record<string, Operation[]>) {
  const allTargets = targets.includes(link) ? [...world.allTargets, link] : world.allTargets;
  const base = report(operations);
  const entries = base.targets.map((entry) => ({ ...entry, outcome }));
  return scopeProposals({ ...world, targets, allTargets, report: { ...base, targets: entries } });
}

describe("proposal result of a connection target", () => {
  it("calls it removed when the operations remove it", () => {
    for (const outcome of ["removed", "changed", "created"] as const) expect(scope([link], outcome, { t3: [removal] }).proposals).toMatchObject([{ outcome: "removed", operations: [removal] }]);
  });
  it("refuses a removal that does not remove it", () => {
    for (const operations of [[], [protocol("HTTP")]]) expect(scope([link], "removed", { t3: operations })).toMatchObject({ proposals: [], hollowLinkIds: ["link-3"] });
  });
  it("calls a change without effect unchanged", () => {
    for (const outcome of ["changed", "created"] as const) for (const operations of [[], [protocol(null)]]) expect(scope([link], outcome, { t3: operations }).proposals).toMatchObject([{ outcome: "unchanged", operations: [] }]);
    expect(scope([link], "changed", { t3: [protocol("HTTP")] }).proposals).toMatchObject([{ outcome: "changed" }]);
  });
  it("does not count a removed connection as the removal of the entity it leaves", () => {
    const shared: Operation = { op: "remove", target: "c1" };
    expect(scope(world.allTargets, "changed", { t1: [shared], t2: [shared] }).proposals).toMatchObject([{ outcome: "changed", operations: [shared] }, { outcome: "unchanged", operations: [] }]);
    expect(scope(world.allTargets, "removed", { t1: [shared], t2: [{ op: "remove", target: "t2" }] })).toMatchObject({ proposals: [{ target: "t2", outcome: "removed" }], hollowLinkIds: ["link-1"] });
  });
});
