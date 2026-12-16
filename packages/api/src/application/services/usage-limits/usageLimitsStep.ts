import { USAGE_LIMITS_REFRESH_MS, type UsageLimitsRefresher } from "./usageLimitsRefresher";

export type UsageLimitsSchedule = (tick: () => Promise<void>, intervalMs: number) => () => void;

const scheduleInterval: UsageLimitsSchedule = (tick, intervalMs) => {
  const timer = setInterval(() => void tick(), intervalMs);
  return () => clearInterval(timer);
};

export class UsageLimitsStep {
  constructor(private readonly refresher: Pick<UsageLimitsRefresher, "run">, private readonly schedule: UsageLimitsSchedule = scheduleInterval, private readonly intervalMs = USAGE_LIMITS_REFRESH_MS) {}

  async start() {
    void this.refresher.run();
    return this.schedule(() => this.refresher.run(), this.intervalMs);
  }
}

export const DISABLED_USAGE_LIMITS_STEP = { start: async () => () => undefined };
