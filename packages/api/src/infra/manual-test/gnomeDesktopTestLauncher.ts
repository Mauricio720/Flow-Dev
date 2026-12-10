import { chmod, mkdir, writeFile, access } from "node:fs/promises";
import { constants } from "node:fs";
import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import type { DesktopTestLauncher, DesktopTestLaunchInput, DesktopTestLaunchResult } from "../../application/manual-test/desktopTestLauncher";
import { TerminalUnavailable } from "../../application/manual-test/desktopTestLauncher";
import { manualTestScript } from "./manualTestScript";
import { waitForManualTestUrl } from "./manualTestUrlWait";
import { terminalEnvironment } from "../terminal/terminalEnvironment";
import { terminalSessionsRoot } from "../terminal/terminalStateRoot";

const PRIVATE_DIRECTORY_MODE = 0o700;
const PRIVATE_FILE_MODE = 0o600;
const BROWSER_UNAVAILABLE = "Não foi possível abrir o navegador.";
const EDITOR_UNAVAILABLE = "O VS Code não foi encontrado.";
const DISPLAY_VARIABLE = "DISPLAY";
const WAYLAND_DISPLAY_VARIABLE = "WAYLAND_DISPLAY";
type SpawnProcess = (file: string, args: string[], options: SpawnOptions) => ChildProcess;
type LauncherOptions = { spawnProcess?: SpawnProcess; environment?: NodeJS.ProcessEnv; fetchUrl?: (url: string, signal: AbortSignal) => Promise<unknown>; wait?: (ms: number) => Promise<void>; now?: () => number; schedule?: (callback: () => void) => void; browserAvailable?: (environment: NodeJS.ProcessEnv) => Promise<boolean> };

export class GnomeDesktopTestLauncher implements DesktopTestLauncher {
  private readonly deps: Required<LauncherOptions>;
  constructor(options: LauncherOptions = {}) {
    const environment = options.environment ?? process.env;
    this.deps = { spawnProcess: options.spawnProcess ?? spawn, environment, fetchUrl: options.fetchUrl ?? (async (url, signal) => fetch(url, { signal })), wait: options.wait ?? ((ms) => sleep(ms).then(() => undefined)), now: options.now ?? Date.now, schedule: options.schedule ?? setImmediate, browserAvailable: options.browserAvailable ?? ((env) => hasBinary("xdg-open", env)) };
  }

  async open(input: DesktopTestLaunchInput): Promise<DesktopTestLaunchResult> {
    if (!hasDesktopDisplay(this.deps.environment)) throw new TerminalUnavailable();
    const script = await this.writeScript(input.steps);
    if (!(await this.start("gnome-terminal", [`--working-directory=${input.folder}`, "--", "bash", script]))) throw new TerminalUnavailable();
    const notices: string[] = [];
    if (!(await this.start("code", [input.folder]))) notices.push(EDITOR_UNAVAILABLE);
    if (input.url && !(await this.deps.browserAvailable(this.deps.environment))) notices.push(BROWSER_UNAVAILABLE);
    if (input.url) this.deps.schedule(() => void this.openBrowserWhenReady(input.url!));
    return { notices };
  }

  private async writeScript(steps: string[]) {
    const directory = join(dirname(terminalSessionsRoot(this.deps.environment)), "manual-test");
    await mkdir(directory, { recursive: true, mode: PRIVATE_DIRECTORY_MODE });
    await chmod(directory, PRIVATE_DIRECTORY_MODE);
    const file = join(directory, `${randomUUID()}.sh`);
    await writeFile(file, manualTestScript(steps), { mode: PRIVATE_FILE_MODE, flag: "wx" });
    await chmod(file, PRIVATE_FILE_MODE);
    return file;
  }

  private async start(command: string, args: string[]) {
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (started: boolean) => { if (settled) return; settled = true; resolve(started); };
      try {
        const child = this.deps.spawnProcess(command, args, { shell: false, stdio: "ignore", env: terminalEnvironment(this.deps.environment) });
        child.once("spawn", () => finish(true));
        child.once("error", () => finish(false));
      } catch {
        finish(false);
      }
    });
  }

  private async openBrowserWhenReady(url: string) {
    if (await waitForManualTestUrl({ url, fetchUrl: this.deps.fetchUrl, wait: this.deps.wait, now: this.deps.now })) await this.start("xdg-open", [url]);
  }
}

function hasDesktopDisplay(environment: NodeJS.ProcessEnv) {
  return Boolean(environment[DISPLAY_VARIABLE] || environment[WAYLAND_DISPLAY_VARIABLE]);
}

async function hasBinary(binary: string, environment: NodeJS.ProcessEnv) {
  const path = environment.PATH ?? "";
  for (const directory of path.split(":")) {
    if (!directory) continue;
    if (await access(join(directory, binary), constants.X_OK).then(() => true, () => false)) return true;
  }
  return false;
}
