import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodexCatalogStep } from "../terminal/codexCatalogStep";
import type { CodexCatalogPublisher } from "../terminal/codexCatalogPublisher";
import { UsageLimitsStep } from "./usageLimitsStep";

const TWO_MINUTES_MS = 120_000;
const ONE_MINUTE_MS = 60_000;
const TEN_MINUTES_MS = 600_000;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("UsageLimitsStep", () => {
  it("V-03g runs at start and again at 120000 ms, but not at 60000 ms", async () => {
    const run = vi.fn(async () => undefined);
    const stop = await new UsageLimitsStep({ run }).start();
    expect(run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(ONE_MINUTE_MS);
    expect(run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(ONE_MINUTE_MS);
    expect(run).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(TWO_MINUTES_MS);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("does not wait for the first reading before returning from start", async () => {
    const run = vi.fn(() => new Promise<void>(() => {}));
    await expect(new UsageLimitsStep({ run }).start()).resolves.toBeTypeOf("function");
  });

  it("V-16b leaves the Codex catalog on its ten-minute rhythm next to the two-minute readings", async () => {
    const refresh = vi.fn(async () => undefined);
    const run = vi.fn(async () => undefined);
    const stopCatalog = await new CodexCatalogStep({ refresh } as unknown as CodexCatalogPublisher).start();
    const stopUsage = await new UsageLimitsStep({ run }).start();
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS);
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(run).toHaveBeenCalledTimes(6);
    stopCatalog();
    stopUsage();
  });
});
