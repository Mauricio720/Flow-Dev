import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FAKE_CLI } from "../../../test/fixtures/agents/fakeCliPath";
import { CodexIllustrationRunner } from "../agents/codexIllustrationRunner";
import { CodexComprehensionImageGateway } from "./codexComprehensionImageGateway";

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 4]);
const folders: string[] = [];
afterEach(() => { for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true }); });

function home(scenario: unknown, auth = true) {
  const path = mkdtempSync(join(tmpdir(), "image-gateway-"));
  folders.push(path);
  if (auth) { mkdirSync(join(path, ".codex")); writeFileSync(join(path, ".codex/auth.json"), "{}"); }
  writeFileSync(join(path, "fake-scenario.json"), JSON.stringify({ codex: scenario }));
  return path;
}

function gateway(path: string) {
  return new CodexComprehensionImageGateway(new CodexIllustrationRunner({ bin: FAKE_CLI, env: { PATH: process.env.PATH, HOME: path } }));
}

describe("CodexComprehensionImageGateway", () => {
  it("returns PNG bytes and alt text, then removes its isolated working directory", async () => {
    const path = home({ mode: "image", value: { altText: "Fluxo de decisão", png: PNG.toString("base64") } });
    const recordFile = join(path, "record.json");
    writeFileSync(join(path, "fake-scenario.json"), JSON.stringify({ codex: { mode: "image", value: { altText: "Fluxo de decisão", png: PNG.toString("base64") }, recordFile } }));
    const result = await gateway(path).draw({ purpose: "Mostrar uma decisão", scene: "Caminhos se separam em duas direções", signal: new AbortController().signal });
    expect(result).toEqual({ altText: "Fluxo de decisão", png: new Uint8Array(PNG) });
    const record = JSON.parse(readFileSync(recordFile, "utf8")) as { args: string[]; stdin: string; cwd: string };
    expect(record.stdin).toContain("Mostrar uma decisão");
    expect(record.stdin).toContain("A imagem não pode conter texto.");
    expect(record.stdin).not.toContain("conteúdo original da fonte");
    expect(record.args).toContain("image_generation");
    expect(record.args).not.toContain("--disable image_generation");
    for (const tool of ["shell_tool", "apps", "browser_use"]) expect(record.args.join(" ")).toContain(`--disable ${tool}`);
    expect(record.args.join(" ")).toContain('web_search="disabled"');
    expect(record.args).toContain("read-only");
    expect(existsSync(record.cwd)).toBe(false);
  });

  it("reports missing output and rejects invalid or oversized PNG files", async () => {
    const emptyHome = home({ mode: "image", value: { altText: "Sem arquivo" } });
    await expect(gateway(emptyHome).draw(input())).rejects.toMatchObject({ reason: "image_missing" });
    for (const bytes of [Buffer.from("not a png"), Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])]) {
      const path = home({ mode: "image", value: { altText: "Imagem", png: bytes.toString("base64") } });
      await expect(gateway(path).draw(input())).rejects.toMatchObject({ reason: "invalid_output" });
    }
  });

  it("maps missing Codex authentication before the CLI starts", async () => {
    const path = home({ mode: "image", value: { altText: "Image", png: PNG.toString("base64") } }, false);
    await expect(gateway(path).draw(input())).rejects.toMatchObject({ reason: "agent_unavailable" });
  });
});

function input() { return { purpose: "Explique uma decisão", scene: "Duas rotas com destinos diferentes", signal: new AbortController().signal }; }
