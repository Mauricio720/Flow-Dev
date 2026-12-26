import type { LiveBase, liveReads } from "./automation-live-reads";
import { manualCalls } from "./automation-manual-support";
import { cycleAtCurrentTime } from "./review-cycle-sessions-support";
import { sendMessage } from "./session-worker-support";

const MAX_TICKS = 60;
type Stage = "review" | "qa" | "regression";

export function liveActions(world: LiveBase & ReturnType<typeof liveReads>) {
  const tick = () => cycleAtCurrentTime(world);
  const ticks = async (count: number) => { for (let index = 0; index < count; index += 1) await tick(); };
  const until = async (reached: () => Promise<boolean>) => {
    for (let index = 0; index < MAX_TICKS; index += 1) {
      if (await reached()) return;
      await tick();
    }
    throw new Error(`Estado esperado não alcançado: ${JSON.stringify(await snapshot(world))}`);
  };
  const stageReached = (stage: string) => until(async () => (await world.automation()).stage === stage);
  const pausedWith = (pauseCode: string) => until(async () => (await world.automation()).pauseCode === pauseCode);
  const completed = () => until(async () => (await world.automation()).state === "completed");
  const revision = async () => (await world.automation()).revision;
  const control = async (action: "pause" | "resume" | "cancel") => world.controller[action](world.actor, { ...world.scope, revision: await revision() });
  const latest = async (purpose: string) => (await world.sessions(purpose)).at(-1);
  const sessionHeld = (purpose: string, count = 1) => until(async () => (await world.sessions(purpose)).length >= count && world.runtime.runners.get((await latest(purpose))!.id)?.blocked === true);
  const release = async (purpose: string) => { await sendMessage(world, (await latest(purpose))!.id, "pode seguir"); };
  return { tick, ticks, until, stageReached, pausedWith, completed, control, sessionHeld, release, stageRequest: stageRequest(world) };
}

function stageRequest(world: LiveBase & ReturnType<typeof liveReads>) {
  return async (stage: Stage, action: "accept" | "fix" | "retry" | "stop") => {
    const cycle = (await world.cycles(stage)).at(-1)!;
    return manualCalls(world).request(stage, action, cycle);
  };
}

async function snapshot(world: ReturnType<typeof liveReads>) {
  const automation = await world.automation();
  const cycles = (await world.cycles()).map(({ kind, state, round, pendingAction, failure }) => ({ kind, state, round, pendingAction, failure }));
  const sessions = (await world.sessions()).map(({ purpose, status, launchError }) => ({ purpose, status, launchError }));
  const publications = (await world.publications()).map(({ state, reason }) => ({ state, reason }));
  return { automation: { state: automation.state, stage: automation.stage, pauseCode: automation.pauseCode, pauseReason: automation.pauseReason }, cycles, sessions, publications };
}
