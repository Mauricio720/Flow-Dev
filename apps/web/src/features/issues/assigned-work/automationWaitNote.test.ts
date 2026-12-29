import { describe, expect, it } from "vitest";
import { automationDataOf, automationOf } from "@/test/automation";
import { sessionOf } from "@/test/execution";
import { GENERATION_ANSWER_NOTE, GENERATION_WORKING_NOTE, OTHER_WORKING_NOTE, automationWaitNote } from "./automationWaitNote";

const generation = sessionOf({ purpose: "generate_tasks" });
const waitingOn = (needsAnswer: boolean) => automationDataOf(automationOf({ sessionId: generation.id, needsAnswer }));

describe("automationWaitNote", () => {
  it("names the generation session that holds the plan", () => {
    expect(automationWaitNote(waitingOn(true), [generation])).toBe(GENERATION_ANSWER_NOTE);
    expect(automationWaitNote(waitingOn(false), [generation])).toBe(GENERATION_WORKING_NOTE);
  });

  it("tells about any other session outside the plan", () => {
    expect(automationWaitNote(waitingOn(false), [{ ...generation, purpose: "route" }])).toBe(OTHER_WORKING_NOTE);
  });

  it("stays silent while a plan session runs, outside the execution or without a running automation", () => {
    expect(automationWaitNote(waitingOn(true), [{ ...generation, purpose: "plan_item" }])).toBeNull();
    expect(automationWaitNote(automationDataOf(automationOf({ stage: "review", sessionId: generation.id })), [generation])).toBeNull();
    expect(automationWaitNote(automationDataOf(null), [generation])).toBeNull();
    expect(automationWaitNote({ ...waitingOn(true), route: "direct" }, [generation])).toBeNull();
  });
});
