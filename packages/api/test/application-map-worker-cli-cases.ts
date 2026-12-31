import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applicationMapWorld } from "./application-map-support";
import { cliRunner, fakeCliHome, mapContent, mapWorker, PROVIDER_CHOICE, PROVIDERS, requestRows, scenario, seedEntity, sendRequest, useChoice, type Provider } from "./application-map-cli-support";
import { FIXTURES_DIRECTORY } from "./fixtures/agents/fakeCliPath";

const replay = (file: string) => ({ mode: "fixture", file: join(FIXTURES_DIRECTORY, file), exitCode: 1 });
const SIGNED_OUT = { claude: replay("claude/not-signed-in.json"), codex: replay("codex/not-signed-in.jsonl") };
const LIMIT = { claude: replay("claude/usage-limit.json"), codex: replay("codex/usage-limit.jsonl") };

async function failingRequest(provider: Provider, setup: { answer?: unknown; signedIn?: boolean; missing?: boolean }) {
  const world = await applicationMapWorld();
  await useChoice(world, PROVIDER_CHOICE[provider]);
  const before = await seedEntity(world);
  const home = await fakeCliHome(setup.signedIn ?? true);
  await scenario(home, { [provider]: setup.answer });
  const runner = cliRunner(home, setup.missing ? join(home, "sem-cli") : undefined);
  await sendRequest(world, "falha");
  return { world, before, worker: mapWorker(world, runner) };
}

async function expectFinal(context: Awaited<ReturnType<typeof failingRequest>>, reason: string) {
  await context.worker.tick();
  await context.worker.tick();
  expect(await requestRows(context.world)).toMatchObject([{ state: "failed", reason, attempts: 1 }]);
  expect(await mapContent(context.world)).toEqual(context.before);
}

describe.each(PROVIDERS)("application map agent failures through %s", (provider) => {
  it("V-06b fails with agent_missing when the CLI is not installed", async () => {
    await expectFinal(await failingRequest(provider, { missing: true }), "agent_missing");
  });

  it("V-06c fails with agent_signed_out from the CLI answer without an automatic retry", async () => {
    await expectFinal(await failingRequest(provider, { answer: SIGNED_OUT[provider] }), "agent_signed_out");
  });

  it("V-06d fails with usage_limit", async () => {
    await expectFinal(await failingRequest(provider, { answer: LIMIT[provider] }), "usage_limit");
  });

  it("V-06b V-06d keeps an unclassified failure apart, retrying it once", async () => {
    const context = await failingRequest(provider, { answer: { mode: "fail", stderr: "falha qualquer", exitCode: 3 } });
    await context.worker.tick();
    expect(await requestRows(context.world)).toMatchObject([{ state: "queued", attempts: 1 }]);
    await context.worker.tick();
    expect(await requestRows(context.world)).toMatchObject([{ state: "failed", reason: "provider_failed", attempts: 2 }]);
    expect(await mapContent(context.world)).toEqual(context.before);
  });
});

it("V-06c fails with agent_signed_out when Codex has no login file", async () => {
  await expectFinal(await failingRequest("codex", { signedIn: false }), "agent_signed_out");
});
