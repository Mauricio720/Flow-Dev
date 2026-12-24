import { taskTerminalSessions } from "../src/infra/database/schema";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { workerWorld } from "./session-worker-support";
import { accountSetup, type AccountSetupOptions } from "./limit-accounts-support";

export const LIMIT_DETAIL = "You've hit your 5-hour limit · resets 8:30pm (America/Sao_Paulo)";
const MAX_SETTLE_ROUNDS = 40;
const SETTLE_ROUNDS = 6;
const SETTLE_PAUSE_MS = 20;
export const HOLD: ScriptStep[] = [{ kind: "wait_message" }];
export const LIMIT_AT_START: ScriptStep[] = [{ kind: "fail", detail: LIMIT_DETAIL, limit: true }];
export const LIMIT_IN_TURN: ScriptStep[] = [{ kind: "text", text: "Resposta parcial" }, { kind: "crash", detail: LIMIT_DETAIL, limit: true }];

type Options = AccountSetupOptions & { scripts: ScriptStep[][] };

export async function limitWorld({ scripts, enabled = true, percents = [0, 40, 85] }: Options) {
  const started: string[] = [];
  const script = ({ sessionId }: { sessionId: string }) => {
    if (!started.includes(sessionId)) started.push(sessionId);
    return scripts[started.indexOf(sessionId)] ?? HOLD;
  };
  const world = await workerWorld({ script }, { permissions: undefined });
  const { setup } = world;
  const { pessoal, trabalho, extra, gate, logOut } = await accountSetup(setup, { enabled, percents });
  world.worker = world.build({ accountGate: gate });
  const sessions = async () => {
    const rows = await setup.database.select().from(taskTerminalSessions);
    const chain = rows.filter((row) => row.continuesSessionId === null);
    while (true) {
      const next = rows.find((row) => row.continuesSessionId === chain.at(-1)?.id);
      if (!next) return chain;
      chain.push(next);
    }
  };
  const tickAndSettle = async () => {
    for (let round = 0; round < MAX_SETTLE_ROUNDS; round += 1) {
      const opening = (await sessions()).some((session) => session.status === "opening");
      if (round >= SETTLE_ROUNDS && !opening) return;
      await world.worker.supervisor.tick();
      await world.settle();
      await new Promise((resolve) => setTimeout(resolve, SETTLE_PAUSE_MS));
    }
  };
  return { ...world, pessoal, trabalho, extra, gate, sessions, tickAndSettle, logOut, started };
}

export type LimitWorld = Awaited<ReturnType<typeof limitWorld>>;
