import { afterEach, describe, expect, it } from "vitest";
import { mapEntities, mapEntityGuides, projectMaps, taskMapContextDeliveries, taskMapContexts, taskMapProposalRuns, taskMapProposals, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import { constraintWorld } from "./map-work-cycle-constraints-support";

afterEach(closeTaskFixture);

const rejection = (name: string) => ({ cause: { constraint_name: name } });

describe("0084 map work cycle constraints", () => {
  it("V-13b refuses a second active run, a repeated proposal and a delivery without exactly one destination", async () => {
    const { database, run, proposal, sessionId, operationId, contextId } = await constraintWorld();
    await database.insert(taskMapProposalRuns).values(run);
    await expect(database.insert(taskMapProposalRuns).values({ ...run, state: "generating" })).rejects.toMatchObject(rejection("task_map_proposal_runs_active_unique"));
    await database.insert(taskMapProposals).values(proposal);
    await expect(database.insert(taskMapProposals).values(proposal)).rejects.toMatchObject(rejection("task_map_proposals_reconciliation_link_unique"));
    await expect(database.insert(taskMapContextDeliveries).values({ contextId })).rejects.toMatchObject(rejection("task_map_context_deliveries_destination_check"));
    await expect(database.insert(taskMapContextDeliveries).values({ contextId, sessionId, operationId })).rejects.toMatchObject(rejection("task_map_context_deliveries_destination_check"));
  });

  it.each(["rejected", "unchanged"])("V-13b refuses a %s decision without a reason", async (decision) => {
    const { database, proposal } = await constraintWorld();
    for (const decisionReason of [null, undefined, "", "   "]) await expect(database.insert(taskMapProposals).values({ ...proposal, decision, decisionReason })).rejects.toMatchObject(rejection("task_map_proposals_decision_reason_check"));
    await expect(database.insert(taskMapProposals).values({ ...proposal, decision, decisionReason: "Conferido" })).resolves.toBeDefined();
  });

  it("V-13b accepts a proposal accepted or undecided without a reason", async () => {
    const { database, proposal, links } = await constraintWorld();
    await expect(database.insert(taskMapProposals).values({ ...proposal, decision: "accepted" })).resolves.toBeDefined();
    await expect(database.insert(taskMapProposals).values({ ...proposal, linkId: links[1]!.id })).resolves.toBeDefined();
  });

  it("V-13c refuses a guide of another map, an unknown kind and a repeated path", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const other = await setup.createProject({ githubId: "303", nodeId: "R_303", owner: "acme", name: "other", visibility: "private", archived: false }, "Other");
    const [map] = await setup.database.insert(projectMaps).values({ projectId: other.id }).returning();
    const guide = { mapId: links[0]!.mapId, entityId: links[0]!.entityId!, kind: "rule", name: "code-standards", path: ".agents/rules/code-standards.md", createdByUserId: setup.ownerId };
    await expect(setup.database.insert(mapEntityGuides).values({ ...guide, mapId: map!.id })).rejects.toMatchObject(rejection("map_entity_guides_entity_fk"));
    await expect(setup.database.insert(mapEntityGuides).values({ ...guide, kind: "manual" })).rejects.toMatchObject(rejection("map_entity_guides_kind_check"));
    await setup.database.insert(mapEntityGuides).values(guide);
    await expect(setup.database.insert(mapEntityGuides).values(guide)).rejects.toMatchObject(rejection("map_entity_guides_unique"));
    await expect(setup.database.select().from(mapEntities)).resolves.toHaveLength(3);
  });

  it("V-13d accepts the map session purpose and pause code and refuses unknown values", async () => {
    const { database, session, automation } = await constraintWorld();
    await expect(database.insert(taskTerminalSessions).values({ ...session, id: undefined, purpose: "map_unknown" })).rejects.toMatchObject(rejection("task_terminal_sessions_purpose_check"));
    await expect(automation("map_unknown")).rejects.toMatchObject(rejection("task_automations_pause_code_check"));
    await expect(automation("map_pending")).resolves.toBeDefined();
    await expect(database.select().from(tasks)).resolves.toHaveLength(1);
  });
});
