import { logComprehensionLoopError } from "./comprehensionWorkerEvents";

const QUEUE_POLL_MS = 5_000;

export type ComprehensionLoop = { tick(signal?: AbortSignal): Promise<boolean> };
export type ComprehensionPoolOptions = { pollMs?: number };

export class ComprehensionWorkerPool {
  constructor(private readonly text: ComprehensionLoop, private readonly illustrations: ComprehensionLoop, private readonly options: ComprehensionPoolOptions = {}) {}

  async run(signal: AbortSignal) {
    await Promise.all([this.loop("text", this.text, signal), this.loop("illustration", this.illustrations, signal)]);
  }

  private async loop(name: string, worker: ComprehensionLoop, signal: AbortSignal) {
    while (!signal.aborted) {
      const processed = await worker.tick(signal).catch((error) => {
        logComprehensionLoopError(name, error);
        return false;
      });
      if (!processed) await delay(this.options.pollMs ?? QUEUE_POLL_MS, signal);
    }
  }
}

function delay(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, milliseconds);
    signal.addEventListener("abort", done);
  });
}
