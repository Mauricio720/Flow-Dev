export type DesktopTestLaunchInput = { folder: string; steps: string[]; url: string | null };
export type DesktopTestLaunchResult = { notices: string[] };

export interface DesktopTestLauncher {
  open(input: DesktopTestLaunchInput): Promise<DesktopTestLaunchResult>;
}

export class TerminalUnavailable extends Error {
  constructor() {
    super("Não foi possível abrir um terminal nesta máquina.");
    this.name = "TerminalUnavailable";
  }
}
