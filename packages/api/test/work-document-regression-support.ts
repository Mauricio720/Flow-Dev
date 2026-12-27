import { eq } from "drizzle-orm";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskReviewCycles } from "../src/infra/database/schema";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { cycle } from "./session-worker-support";

type World = Awaited<ReturnType<typeof regressionCycleWorkerWorld>>;

const MAX_TICKS = 12;
const STAGE = "docs/specs/login/regressao/etapa.md";
const TABLE = "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|";
export const REGRESSION_ONE = `${TABLE}\n| F-01 | src/login.test.ts › login | feature | falha nesta branch |\n## Correções sugeridas\n### F-01\nAjustar o retorno da função.`;
export const REGRESSION_TWO = TABLE;
const pause: ScriptStep[] = [{ kind: "end_turn" }, { kind: "wait_message" }];
const round = (number: number, content: string, stage: string): ScriptStep[] => {
  const path = `docs/specs/login/regressao/2026-12-27-rodada-${number}.md`;
  return [{ kind: "write_file", path, content }, { kind: "write_file", path: STAGE, content: `etapa: ${stage}\nrelatorio: ${path}\n` }, ...pause];
};

function scripts({ purpose }: ScriptContext): ScriptStep[] {
  if (purpose === "regression_execute") return [{ kind: "write_file", path: "src/login.ts", content: "export const fixed = true;" }, { kind: "write_file", path: STAGE, content: "etapa: regressao\n" }, ...pause];
  return [...round(1, REGRESSION_ONE, "quebras"), ...round(2, REGRESSION_TWO, "aprovada")];
}

async function cycleRow(world: World) {
  const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id));
  return row!;
}

async function runUntil(world: World, state: string) {
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    await cycle(world);
    const row = await cycleRow(world);
    if (row.state === state) return row;
    world.clock.advance(1_000);
  }
  throw new Error(`Ciclo não chegou ao estado ${state}`);
}

export async function regressionRounds() {
  const world = await regressionCycleWorkerWorld(scripts);
  const { id, revision } = await runUntil(world, "caveats");
  await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: id, revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
  await runUntil(world, "approved");
  return world;
}
