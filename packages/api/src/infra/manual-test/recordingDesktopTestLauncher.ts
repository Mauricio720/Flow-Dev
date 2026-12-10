import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { DesktopTestLauncher, DesktopTestLaunchInput, DesktopTestLaunchResult } from "../../application/manual-test/desktopTestLauncher";

export class RecordingDesktopTestLauncher implements DesktopTestLauncher {
  constructor(private readonly logFile: string) {}

  async open(input: DesktopTestLaunchInput): Promise<DesktopTestLaunchResult> {
    await mkdir(dirname(this.logFile), { recursive: true, mode: 0o700 });
    await appendFile(this.logFile, `${JSON.stringify(input)}\n`, { mode: 0o600 });
    return { notices: [] };
  }
}
