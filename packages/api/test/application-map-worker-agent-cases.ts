import { join } from "node:path";
import { expect, it } from "vitest";
import { createAgentSettingsService } from "../src/infra/agentComposition";
import { applicationMapWorld } from "./application-map-support";
import { ANSWER, cliRunner, fakeCliHome, mapWorker, PROVIDER_CHOICE, recorded, requestRows, scenario, sendRequest } from "./application-map-cli-support";

const DEFAULT_CHOICE = PROVIDER_CHOICE.claude;

it("V-06g uses Codex on the request after the administrator changes the agent and records the choice", async () => {
  const world = await applicationMapWorld();
  const home = await fakeCliHome();
  const claude = join(home, "claude.json");
  const codex = join(home, "codex.json");
  await scenario(home, { claude: { ...ANSWER, recordFile: claude }, codex: { ...ANSWER, recordFile: codex } });
  const worker = mapWorker(world, cliRunner(home));
  const first = await sendRequest(world, "antes");
  await worker.tick();
  expect((await recorded(claude)).args).toContain("sonnet");
  await createAgentSettingsService(world.state.database).update(world.admin, { projectId: world.project.id, agent: "system_design", ...PROVIDER_CHOICE.codex, expectedVersion: 0 });
  const second = await sendRequest(world, "depois");
  await worker.tick();
  const { args } = await recorded(codex);
  expect(args).toEqual(expect.arrayContaining(["exec", "gpt-6.1-sol", "model_reasoning_effort=high"]));
  const rows = await requestRows(world);
  expect(rows.find((row) => row.id === first)).toMatchObject({ state: "done", ...DEFAULT_CHOICE });
  expect(rows.find((row) => row.id === second)).toMatchObject({ state: "done", ...PROVIDER_CHOICE.codex });
});
