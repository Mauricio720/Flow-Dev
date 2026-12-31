import { join } from "node:path";
import { expect, it } from "vitest";
import { applicationMapWorld } from "./application-map-support";
import { ANSWER, cliRunner, fakeCliHome, mapWorker, PROVIDER_CHOICE, recorded, requestRows, scenario, sendRequest, useChoice, type Provider } from "./application-map-cli-support";

const CODEX_DISABLED = ["shell_tool", "unified_exec", "multi_agent", "apps", "browser_use", "computer_use", "plugins", "hooks"];
const FORBIDDEN = ["--mcp-config", "--allowedTools", "--add-dir", "--dangerously-skip-permissions", "--dangerously-bypass-approvals-and-sandbox", "--full-auto"];

async function callOf(provider: Provider) {
  const world = await applicationMapWorld();
  await useChoice(world, PROVIDER_CHOICE[provider]);
  const home = await fakeCliHome();
  const recordFile = join(home, "chamada.json");
  await scenario(home, { [provider]: { ...ANSWER, recordFile } });
  await sendRequest(world, "argumentos");
  await mapWorker(world, cliRunner(home)).tick();
  expect(await requestRows(world)).toMatchObject([{ state: "done", provider }]);
  const call = await recorded(recordFile);
  for (const flag of FORBIDDEN) expect(call.args).not.toContain(flag);
  expect(call.args.filter((argument) => argument.includes("mcp_servers"))).toEqual([]);
  expect(call.env).not.toHaveProperty("DATABASE_URL");
  expect(call.cwd).not.toContain(process.cwd());
  return call;
}

const following = (args: string[], flag: string) => args.flatMap((argument, index) => argument === flag ? [args[index + 1]] : []);

it("V-06f calls Claude without tools and without MCP", async () => {
  const { args } = await callOf("claude");
  expect(following(args, "--tools")).toEqual([""]);
  expect(args).toContain("--strict-mcp-config");
  expect(args).toContain("--no-session-persistence");
});

it("V-06f calls Codex without tools, without MCP, read only and without web", async () => {
  const { args } = await callOf("codex");
  expect(following(args, "-s")).toEqual(["read-only"]);
  expect(following(args, "-c")).toContain('web_search="disabled"');
  expect(following(args, "--disable")).toEqual(expect.arrayContaining(CODEX_DISABLED));
  expect(args).toEqual(expect.arrayContaining(["--ephemeral", "--ignore-user-config", "--ignore-rules"]));
});
