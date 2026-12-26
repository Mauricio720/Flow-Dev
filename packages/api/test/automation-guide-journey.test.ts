import { asc } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskManualTestGuides } from "../src/infra/database/schema";
import { composedStepWorld } from "./automation-composed-step-support";
import { automationRow } from "./automation-engine-support";
import { closeLiveWorld, held, liveConfig, liveWorld, QA_AGENTS } from "./automation-live-support";
import { IDLE, QA_FIX, QA_PLAN, qaRound, REVIEW_FIX, reviewTurn } from "./automation-live-scripts";
import { AGENT, HOME_MACHINE } from "./automation-world-support";
import { completeTask } from "./plan-run-step-support";

const ONE_SESSION = [{ taskIds: ["task_01", "task_02"] }];
const BOTH_TASKS = () => [completeTask("01")[0]!, ...completeTask("02")];
const UNFINISHED = ["queued", "generating"];
const CORRECTIONS = [
  { trigger: "review_fixed", next: "regression" as const, config: liveConfig, scripts: { review: () => [...reviewTurn("001", "execute"), ...reviewTurn("002", "aprovada")], review_execute: () => REVIEW_FIX } },
  { trigger: "qa_fixed", next: "regression" as const, config: { ...liveConfig, qa: QA_AGENTS }, scripts: { qa: () => [...QA_PLAN, ...qaRound(1, "execute"), ...qaRound(2, "aprovada")], qa_execute: () => QA_FIX } },
];

afterEach(closeLiveWorld);

type World = Awaited<ReturnType<typeof liveWorld>>;
const triggers = async (world: World) => (await world.setup.database.select().from(taskManualTestGuides).orderBy(asc(taskManualTestGuides.createdAt))).map((guide) => guide.trigger);
const unfinishedGuides = async (world: World) => (await world.setup.database.select().from(taskManualTestGuides)).filter((guide) => UNFINISHED.includes(guide.state));

describe("automation and the manual test guide", () => {
  it.each(UNFINISHED)("V-03d does not start the next stage while the guide is %s", async (state) => {
    const world = await composedStepWorld({ stage: "review" });
    const guide = { taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, actorId: world.setup.ownerId, trigger: "tasks_completed", state, ...AGENT };
    await world.setup.database.insert(taskManualTestGuides).values(guide);
    await world.step.run();
    expect(await world.cycles()).toEqual([]);
    expect(await automationRow(world)).toMatchObject({ state: "running", sequence: 0 });
    await world.setup.database.update(taskManualTestGuides).set({ state: "ready" });
    await world.step.run();
    expect(await world.cycles()).toMatchObject([{ kind: "review" }]);
  });

  it("V-03d waits for the guide being written when the execution ended during a pause", async () => {
    const world = await liveWorld({ items: ONE_SESSION, scripts: { plan_item: () => held(BOTH_TASKS()), manual_test: () => held(IDLE) } });
    await world.start({ config: liveConfig });
    await world.sessionHeld("plan_item");
    await world.control("pause");
    await world.release("plan_item");
    await world.sessionHeld("manual_test");
    await world.control("resume");
    await world.ticks(4);
    expect(await world.cycles("review")).toEqual([]);
    await world.release("manual_test");
    await world.until(async () => (await world.cycles("review")).length === 1);
    expect(await unfinishedGuides(world)).toEqual([]);
  });

  it("V-03d does not start the review between the end of the execution and the queued guide", async () => {
    const world = await liveWorld({ items: ONE_SESSION, scripts: { plan_item: BOTH_TASKS, manual_test: () => held(IDLE) } });
    await world.start({ config: liveConfig });
    await world.sessionHeld("manual_test");
    expect(await world.cycles("review")).toEqual([]);
    await world.release("manual_test");
    await world.until(async () => (await world.cycles("review")).length === 1);
  });

  it.each(CORRECTIONS)("V-03d waits for the guide of a $trigger correction before the next stage", async ({ config, scripts, trigger, next }) => {
    const world = await liveWorld({ items: ONE_SESSION, scripts: { plan_item: BOTH_TASKS, manual_test: () => held(IDLE), ...scripts } });
    await world.start({ config });
    await world.sessionHeld("manual_test");
    await world.release("manual_test");
    await world.sessionHeld("manual_test", 2);
    expect(await triggers(world)).toEqual(["tasks_completed", trigger]);
    await world.ticks(4);
    expect(await world.cycles(next)).toEqual([]);
    await world.release("manual_test");
    await world.until(async () => (await world.cycles(next)).length === 1);
  });
});
