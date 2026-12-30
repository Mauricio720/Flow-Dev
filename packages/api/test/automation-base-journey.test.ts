import { rename, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DONE, closeLiveWorld, held, liveConfig, liveWorld, type LiveWorld } from "./automation-live-support";
import { regressionTurn, reviewTurn } from "./automation-live-scripts";
import { BASE_CONTENT, WORK_CONTENT, advanceBranchWith } from "./regression-integration-support";
import { githubOf } from "./worktree-support";

const BASE = "development";

afterEach(closeLiveWorld);

async function atRegression() {
  const world = await liveWorld({ statuses: DONE, items: null, scripts: { review: () => held(reviewTurn("001", "aprovada")), regression: () => held(regressionTurn(1, "aprovada")) } });
  await world.start({ config: liveConfig });
  await world.sessionHeld("review");
  await mkdir(dirname(join(world.worktree, "src/a.ts")), { recursive: true });
  await writeFile(join(world.worktree, "src/a.ts"), WORK_CONTENT);
  await world.release("review");
  await world.sessionHeld("regression");
  return world;
}

const advanceBase = (world: LiveWorld, path: string) => advanceBranchWith(world, { branch: BASE, path, content: BASE_CONTENT });

describe("automação ao publicar com a base diferente", () => {
  it("V-08f publica sem repetir a Regressão quando a base avança sem conflito", async () => {
    const world = await atRegression();
    await advanceBase(world, "src/other.ts");
    await world.release("regression");
    await world.completed();
    expect(await world.cycles("regression")).toHaveLength(1);
    expect(await world.publications()).toMatchObject([{ state: "opened", baseBranch: BASE }]);
  });

  it("V-08d pausa com o motivo, sem nova Regressão, quando o GitHub está fora do ar ao publicar", async () => {
    const world = await atRegression();
    await rename(githubOf(world.clone), `${githubOf(world.clone)}.off`);
    await world.release("regression");
    await world.until(async () => (await world.automation()).state === "paused");
    expect(await world.automation()).toMatchObject({ pauseReason: "Não foi possível conferir a base. Tente de novo." });
    await world.ticks(3);
    expect(await world.cycles("regression")).toHaveLength(1);
    expect(await world.publications()).toEqual([]);
  });

  it("V-08h continua, abre uma Regressão nova e registra a repetição quando há conflito ao publicar", async () => {
    const world = await atRegression();
    await advanceBase(world, "src/a.ts");
    await world.release("regression");
    await world.until(async () => (await world.cycles("regression")).length === 2);
    expect(await world.automation()).toMatchObject({ state: "running", stage: "regression", pauseCode: null });
    expect(await world.history()).toContainEqual(expect.objectContaining({ kind: "retried", stage: "regression" }));
    expect(await world.publications()).toEqual([]);
  });
});
