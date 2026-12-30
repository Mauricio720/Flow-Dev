import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { HookPayload, RuntimeExit, RuntimeHandlers } from "../../application/terminal/agentSessionRuntime";
import { ScriptedSessionRuntime } from "./scriptedSessionRuntime";

const folders: string[] = [];
afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
});

async function scene() {
  const root = await mkdtemp(join(tmpdir(), "script-file-"));
  folders.push(root);
  const clone = join(root, "clone");
  const hooks: HookPayload[] = [];
  const exits: RuntimeExit[] = [];
  const handlers: RuntimeHandlers = { onAssistantText: () => undefined, onHook: (payload) => hooks.push(payload), onPermission: async () => ({ behavior: "allow" }), onExit: (outcome) => exits.push(outcome) };
  return { root, clone, hooks, exits, handlers };
}

const startWith = (runtime: ScriptedSessionRuntime, context: Awaited<ReturnType<typeof scene>>, prompt = "oi") => runtime.start({ sessionId: "s1", cwd: context.clone, prompt, contextDir: join(context.root, "ctx"), permissionMode: "bypass", handlers: context.handlers });

describe("scripted write_file step", () => {
  it("V-38f writes the file inside the clone and delivers a PostToolUse Write hook with its absolute path", async () => {
    const context = await scene();
    const content = "---\nstatus: pending\n---\n";
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: "docs/specs/login/task_01.md", content }] });
    await startWith(runtime, context).settled();
    const target = join(context.clone, "docs/specs/login/task_01.md");
    expect(await readFile(target, "utf8")).toBe(content);
    const write = context.hooks.find((hook) => hook.hook_event_name === "PostToolUse");
    expect(write).toMatchObject({ tool_name: "Write", tool_input: { file_path: target, content }, cwd: context.clone });
    expect(context.exits).toEqual([]);
  });

  it("V-38f refuses a path outside the clone without writing, and ends the session as failed", async () => {
    const context = await scene();
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: "../fora.md", content: "x" }, { kind: "write_file", path: "depois.md", content: "y" }] });
    await startWith(runtime, context).settled();
    await expect(stat(join(context.root, "fora.md"))).rejects.toThrow();
    await expect(stat(join(context.clone, "depois.md"))).rejects.toThrow();
    expect(context.exits).toEqual([{ kind: "failed", detail: "O roteiro tentou gravar fora do clone: ../fora.md" }]);
    expect(context.hooks.some((hook) => hook.hook_event_name === "PostToolUse")).toBe(false);
  });

  it("V-38f refuses an absolute path outside the clone", async () => {
    const context = await scene();
    const outside = join(context.root, "absoluto.md");
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: outside, content: "x" }] });
    await startWith(runtime, context).settled();
    await expect(stat(outside)).rejects.toThrow();
    expect(context.exits).toHaveLength(1);
  });

  it("takes the path and the content value from a prompt line when the step names its prefix", async () => {
    const context = await scene();
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: "sem-relatorio.md", pathFromPrompt: "Relatório: ", content: "status: OPENED" }, { kind: "write_file", path: "etapa.md", valueFromPrompt: "Relatório: ", content: "relatorio: {{value}}" }, { kind: "write_file", path: "sem-linha.md", valueFromPrompt: "ausente: ", content: "{{value}}" }] });
    await startWith(runtime, context, "Publique.\nRelatório: .flow-spec/publicacao/p1.md").settled();
    expect(await readFile(join(context.clone, ".flow-spec/publicacao/p1.md"), "utf8")).toBe("status: OPENED");
    await expect(stat(join(context.clone, "sem-relatorio.md"))).rejects.toThrow();
    expect(await readFile(join(context.clone, "etapa.md"), "utf8")).toBe("relatorio: .flow-spec/publicacao/p1.md");
    expect(await readFile(join(context.clone, "sem-linha.md"), "utf8")).toBe("{{value}}");
  });

  it("V-11a writes the exact PNG bytes of an explicit base64 step and emits no text event", async () => {
    const context = await scene();
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff, 0xfe, 0x80]);
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: "docs/qa/evidence/login.png", content: png.toString("base64"), encoding: "base64" }] });
    await startWith(runtime, context).settled();
    const written = await readFile(join(context.clone, "docs/qa/evidence/login.png"));
    expect(written.equals(png)).toBe(true);
    expect(context.hooks.some((hook) => hook.hook_event_name === "PostToolUse")).toBe(false);
    expect(context.exits).toEqual([]);
  });

  it("V-11a keeps a textual file with a binary-looking extension as text", async () => {
    const context = await scene();
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: "nota.png", content: "texto puro" }] });
    await startWith(runtime, context).settled();
    expect(await readFile(join(context.clone, "nota.png"), "utf8")).toBe("texto puro");
    expect(context.hooks.some((hook) => hook.hook_event_name === "PostToolUse")).toBe(true);
  });

  it.each([
    ["content that is not base64", { content: "não é base64!", encoding: "base64" }, "O roteiro trouxe base64 inválido em corrompida.png"],
    ["base64 with a broken length", { content: "iVBOR", encoding: "base64" }, "O roteiro trouxe base64 inválido em corrompida.png"],
    ["empty base64", { content: "", encoding: "base64" }, "O roteiro trouxe base64 inválido em corrompida.png"],
    ["an unknown encoding", { content: "aGk=", encoding: "latin1" }, "O roteiro usou uma codificação desconhecida em corrompida.png: latin1"],
  ])("V-11a refuses %s without leaving a corrupted file", async (_name, patch, detail) => {
    const context = await scene();
    const runtime = new ScriptedSessionRuntime({ script: [{ kind: "write_file", path: "corrompida.png", ...patch } as never] });
    await startWith(runtime, context).settled();
    await expect(stat(join(context.clone, "corrompida.png"))).rejects.toThrow();
    expect(context.exits).toEqual([{ kind: "failed", detail }]);
  });
});
