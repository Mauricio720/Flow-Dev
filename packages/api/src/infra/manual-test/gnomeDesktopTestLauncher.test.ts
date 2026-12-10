import { EventEmitter } from "node:events";
import type { ChildProcess, SpawnOptions } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TerminalUnavailable } from "../../application/manual-test/desktopTestLauncher";
import { GnomeDesktopTestLauncher } from "./gnomeDesktopTestLauncher";

const folders: string[] = [];
afterEach(async () => Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))));

describe("GnomeDesktopTestLauncher", () => {
  it("opens the GNOME terminal and VS Code with safe arguments and a private script", async () => {
    const root = await tempRoot();
    const calls: SpawnCall[] = [];
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: root, PATH: "/usr/bin", LD_PRELOAD: "unsafe", DISPLAY: ":0" }, spawnProcess: spawnFake(calls), browserAvailable: async () => true });
    const result = await launcher.open({ folder: "/work/project", steps: ["pnpm dev"], url: null });
    expect(result).toEqual({ notices: [] });
    expect(calls.map(({ command, args }) => [command, args])).toEqual([["gnome-terminal", ["--working-directory=/work/project", "--", "bash", calls[0]!.args[3]!]], ["code", ["/work/project"]]]);
    expect(calls.every(({ options }) => options.shell === false && !options.env?.LD_PRELOAD)).toBe(true);
    const script = calls[0]!.args[3]!;
    expect(await readFile(script, "utf8")).toContain("pnpm dev");
    expect((await stat(script)).mode & 0o777).toBe(0o600);
  });
  it("waits for the third URL poll after returning before launching xdg-open", async () => {
    const calls: SpawnCall[] = [];
    const scheduled: (() => void)[] = [];
    let polls = 0;
    let waits = 0;
    let now = 0;
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => new AbortController().signal);
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: await tempRoot(), DISPLAY: ":0" }, spawnProcess: spawnFake(calls), schedule: (callback) => scheduled.push(callback), fetchUrl: async () => { polls += 1; if (polls < 3) throw new Error("not ready"); }, wait: async (ms) => { expect(ms).toBe(2_000); waits += 1; now += ms; }, now: () => now, browserAvailable: async () => true });
    await launcher.open({ folder: "/work", steps: [], url: "http://localhost:3000" });
    expect(calls.some(({ command }) => command === "xdg-open")).toBe(false);
    scheduled[0]!();
    await settle();
    expect([polls, waits, calls.filter(({ command }) => command === "xdg-open").length]).toEqual([3, 2, 1]);
    expect(timeout).toHaveBeenCalledTimes(3);
    expect(timeout).toHaveBeenCalledWith(2_000);
    timeout.mockRestore();
  });
  it("does not open the browser after 180 seconds without a response", async () => {
    const calls: SpawnCall[] = [];
    const scheduled: (() => void)[] = [];
    let polls = 0;
    let now = 0;
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: await tempRoot(), DISPLAY: ":0" }, spawnProcess: spawnFake(calls), schedule: (callback) => scheduled.push(callback), fetchUrl: async () => { polls += 1; throw new Error("not ready"); }, wait: async (ms) => { now += ms; }, now: () => now, browserAvailable: async () => true });
    await launcher.open({ folder: "/work", steps: [], url: "http://localhost:3000" });
    scheduled[0]!();
    await settle();
    expect([polls, now]).toEqual([90, 180_000]);
    expect(calls.some(({ command }) => command === "xdg-open")).toBe(false);
  });
  it("maps a missing terminal to TerminalUnavailable and reports missing desktop tools", async () => {
    const terminal = new GnomeDesktopTestLauncher({ environment: { HOME: await tempRoot(), DISPLAY: ":0" }, spawnProcess: spawnFake([], ["gnome-terminal"]) });
    await expect(terminal.open({ folder: "/work", steps: [], url: null })).rejects.toBeInstanceOf(TerminalUnavailable);
    const calls: SpawnCall[] = [];
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: await tempRoot(), DISPLAY: ":0" }, spawnProcess: spawnFake(calls, ["code"]), browserAvailable: async () => false, schedule: () => undefined });
    await expect(launcher.open({ folder: "/work", steps: [], url: "http://localhost" })).resolves.toEqual({ notices: ["O VS Code não foi encontrado.", "Não foi possível abrir o navegador."] });
  });
  it("rejects without either display variable before writing the script", async () => {
    const root = await tempRoot();
    const calls: SpawnCall[] = [];
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: root }, spawnProcess: spawnFake(calls) });
    await expect(launcher.open({ folder: "/work", steps: ["pnpm dev"], url: null })).rejects.toBeInstanceOf(TerminalUnavailable);
    expect(calls).toEqual([]);
    expect(await readdir(root)).toEqual([]);
  });
  it("accepts Wayland when X11 display is unset", async () => {
    const calls: SpawnCall[] = [];
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: await tempRoot(), WAYLAND_DISPLAY: "wayland-0" }, spawnProcess: spawnFake(calls), browserAvailable: async () => true });
    await launcher.open({ folder: "/work", steps: [], url: null });
    expect(calls.map(({ command }) => command)).toEqual(["gnome-terminal", "code"]);
  });
  it("does not open a late URL response after the total deadline", async () => {
    const calls: SpawnCall[] = [];
    const scheduled: (() => void)[] = [];
    let now = 0;
    const launcher = new GnomeDesktopTestLauncher({ environment: { HOME: await tempRoot(), DISPLAY: ":0" }, spawnProcess: spawnFake(calls), schedule: (callback) => scheduled.push(callback), fetchUrl: async () => { now = 180_001; }, now: () => now, wait: async () => undefined, browserAvailable: async () => true });
    await launcher.open({ folder: "/work", steps: [], url: "http://localhost:3000" });
    scheduled[0]!();
    await settle();
    expect(calls.some(({ command }) => command === "xdg-open")).toBe(false);
  });
});

type SpawnCall = { command: string; args: string[]; options: SpawnOptions };
function spawnFake(calls: SpawnCall[], failures: string[] = []) {
  return (command: string, args: string[], options: SpawnOptions) => {
    calls.push({ command, args, options });
    const child = new EventEmitter() as ChildProcess;
    queueMicrotask(() => child.emit(failures.includes(command) ? "error" : "spawn", new Error("ENOENT")));
    return child;
  };
}
async function tempRoot() { const root = await mkdtemp(join(tmpdir(), "manual-test-launcher-")); folders.push(root); return root; }
async function settle() { await new Promise((resolve) => setImmediate(resolve)); await new Promise((resolve) => setImmediate(resolve)); }
