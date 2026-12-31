import { access } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applicationMapWorld } from "./application-map-support";
import { cliRunner, fakeCliHome, mapContent, mapWorker, PROVIDER_CHOICE, PROVIDERS, recorded, requestRows, scenario, seedEntity, sendRequest, useChoice } from "./application-map-cli-support";

const CLAUDE_REFUSAL = JSON.stringify({ type: "result", is_error: true, api_error_status: 404, result: "There's an issue with the selected model." });
const REFUSED = { claude: { mode: "raw", stdout: CLAUDE_REFUSAL, exitCode: 1 }, codex: { mode: "fail", stderr: "unknown model", exitCode: 1 } };

describe.each(PROVIDERS)("application map unavailable model on %s", (provider) => {
  it("V-06e fails with model_unavailable when the CLI refuses the model", async () => {
    const world = await applicationMapWorld();
    await useChoice(world, PROVIDER_CHOICE[provider]);
    const before = await seedEntity(world);
    const home = await fakeCliHome();
    const recordFile = join(home, "chamada.json");
    await scenario(home, { [provider]: { ...REFUSED[provider], recordFile } });
    await sendRequest(world, "recusado");
    await mapWorker(world, cliRunner(home)).tick();
    expect((await recorded(recordFile)).args).toContain(PROVIDER_CHOICE[provider].model);
    expect(await requestRows(world)).toMatchObject([{ state: "failed", reason: "model_unavailable", attempts: 1, provider }]);
    expect(await mapContent(world)).toEqual(before);
  });

  it("V-06e fails with model_unavailable without calling the CLI when the saved model left the catalog", async () => {
    const world = await applicationMapWorld();
    await useChoice(world, { ...PROVIDER_CHOICE[provider], model: "modelo-aposentado" });
    const before = await seedEntity(world);
    const home = await fakeCliHome();
    const recordFile = join(home, "chamada.json");
    await scenario(home, { [provider]: { mode: "answer", value: {}, recordFile } });
    await sendRequest(world, "aposentado");
    await mapWorker(world, cliRunner(home)).tick();
    await expect(access(recordFile)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await requestRows(world)).toMatchObject([{ state: "failed", reason: "model_unavailable", model: "modelo-aposentado" }]);
    expect(await mapContent(world)).toEqual(before);
  });
});
