import { describe, expect, it, vi } from "vitest";
import { runWorkers } from "./allWorkers";

describe("runWorkers", () => {
  it("keeps the other workers running when one fails and reports the failure at the end", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const abort = new AbortController();
    const steady = vi.fn((signal: AbortSignal) => new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve())));
    let finished = false;
    const running = runWorkers({ broken: async () => { throw new Error("falhou"); }, steady }, abort.signal).then((result) => { finished = true; return result; });
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith("[workers] broken stopped", expect.any(Error)));
    expect(finished).toBe(false);
    abort.abort();
    expect(await running).toBe(false);
  });
});
