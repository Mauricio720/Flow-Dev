import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FAKE_CLI } from "./fixtures/agents/fakeCliPath";

const API_ROOT = fileURLToPath(new URL("..", import.meta.url));
const SOURCE = "Deve executar os testes.\ntoken: ghp_12345678901234567890\n";
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString("base64");

export async function exampleWorld() {
  const folder = await mkdtemp(join(tmpdir(), "comprehension-example-"));
  const home = join(folder, "home");
  await mkdir(home, { recursive: true });
  await put(folder, ".agents/rules/code-standards.md", SOURCE);
  execFileSync("git", ["init", "-q"], { cwd: folder });
  execFileSync("git", ["add", "-A"], { cwd: folder });
  execFileSync("git", ["-c", "user.name=Tester", "-c", "user.email=test@example.com", "commit", "-qm", "fixture"], { cwd: folder });
  await scenario(home);
  return { folder, home, close: () => rm(folder, { recursive: true, force: true }) };
}

export async function runExample(world: { folder: string; home: string }, args: string[]) {
  return spawnSync("pnpm", ["exec", "tsx", "src/cli/comprehensionExample.ts", ...args], { cwd: API_ROOT, encoding: "utf8", env: { ...process.env, HOME: world.home, FLOW_DEV_EXAMPLE_ROOT: world.folder, FLOW_DEV_CLAUDE_BIN: FAKE_CLI, FLOW_DEV_CODEX_BIN: FAKE_CLI } });
}

export async function scenario(home: string, options: { composition?: unknown; composeFailure?: boolean; illustration?: boolean } = {}) {
  await mkdir(join(home, ".codex"), { recursive: true });
  await writeFile(join(home, ".codex", "auth.json"), "{}");
  const reading = { units: [{ id: "u1", role: "scope", statement: "Deve executar os testes.", kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "code-standards.md", excerpt: "Deve executar os testes." }], severity: null, state: null }] };
  const content = options.illustration ? illustrationOutput() : textOutput();
  const composing = options.composeFailure ? { mode: "fail", stderr: "failed" } : { mode: "answer", value: options.composition ?? content };
  await writeFile(join(home, "fake-scenario.json"), JSON.stringify({ claude: { recordFile: join(home, "claude-record.json"), reading: { mode: "answer", value: reading }, composing }, codex: { mode: "image", recordFile: join(home, "codex-record.json"), value: { altText: "Imagem", png: PNG } } }));
}

export async function readExample(folder: string, id: string, name: string) {
  return JSON.parse(await readFile(join(folder, "packages/api/resources/comprehension-examples", id, name), "utf8")) as Record<string, unknown>;
}

export async function put(root: string, path: string, text: string) {
  const target = join(root, path);
  await mkdir(join(target, ".."), { recursive: true });
  await writeFile(target, text);
}

export function sourceText() { return SOURCE; }

function textOutput() {
  return { plan: { mentalModel: "Regra orienta o teste.", typicalMistake: null, questions: [{ id: "q1", text: "O que fazer?", why: "Entender a regra.", difficulty: "Há uma condição.", learns: null, assumptions: [], priority: 1, representation: "text", unitIds: ["u1"] }] }, sections: [{ id: "s1", title: null, opening: false, layout: "wide", modules: [{ id: "m1", questionId: "q1", title: "Obrigação", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "text", body: "Execute os testes." }] }] };
}

function illustrationOutput() {
  return { plan: { mentalModel: "Um farol orienta barcos.", typicalMistake: null, questions: [{ id: "q1", text: "Como imaginar?", why: "Entender a regra.", difficulty: "Há uma condição.", learns: null, assumptions: [], priority: 1, representation: "illustration", unitIds: ["u1"] }] }, sections: [{ id: "s1", title: null, opening: false, layout: "wide", modules: [{ id: "m1", questionId: "q1", title: "Farol", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "illustration", key: "farol", purpose: "Ensinar orientação", scene: "Um farol ilumina barcos no mar.", analogy: [] }] }] };
}
