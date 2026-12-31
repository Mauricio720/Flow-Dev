import { join } from "node:path";
import { expect, it } from "vitest";
import type { LocalAgentRunner } from "../src/application/agents/localAgentRunner";
import { applicationMapWorld } from "./application-map-support";
import { cliRunner, fakeCliHome, mapContent, mapWorker, PROVIDER_CHOICE, PROVIDERS, recorded, requestRows, scenario, seedEntity, sendRequest, useChoice } from "./application-map-cli-support";

const PRODUCTION_DEADLINE_MS = 5 * 60 * 1000;
const TEST_DEADLINE_MS = 3_000;

it.each(PROVIDERS)("V-05j ends a %s run past the deadline with timeout, 5 min in the production composition", async (provider) => {
  const world = await applicationMapWorld();
  await useChoice(world, PROVIDER_CHOICE[provider]);
  const before = await seedEntity(world);
  const home = await fakeCliHome();
  const recordFile = join(home, "chamada.json");
  await scenario(home, { [provider]: { mode: "sleep", ms: 60_000, recordFile } });
  const real = cliRunner(home);
  const asked: number[] = [];
  const runner: LocalAgentRunner = { run: (request) => { asked.push(request.timeoutMs); return real.run({ ...request, timeoutMs: TEST_DEADLINE_MS }); } };
  await sendRequest(world, "lento");
  await mapWorker(world, runner).tick();
  expect(asked).toEqual([PRODUCTION_DEADLINE_MS]);
  expect((await recorded(recordFile)).args.length).toBeGreaterThan(0);
  expect(await requestRows(world)).toMatchObject([{ state: "failed", reason: "timeout", attempts: 1, leaseUntil: null }]);
  expect(await mapContent(world)).toEqual(before);
});
