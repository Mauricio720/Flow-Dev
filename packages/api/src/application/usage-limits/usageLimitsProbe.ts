import type { UsageLimitsView, UsageProvider } from "./usageLimitsTypes";

export class UsageLimitsReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageLimitsReadError";
  }
}

export interface UsageLimitsProbe {
  read(input: { provider: UsageProvider; home: string | null }): Promise<UsageLimitsView>;
}
