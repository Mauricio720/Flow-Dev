export type UsageProvider = "claude" | "codex";

export type UsageWindow = { label: string; usedPercent: number; resetsAt: string | null; minutes: number | null };

export type ExtraUsage =
  | { provider: "claude"; enabled: boolean; usedCredits: number | null; monthlyLimit: number | null; utilization: number | null; currency: string | null; decimals: number | null }
  | { provider: "codex"; credits: { hasCredits: boolean; unlimited: boolean; balance: string | null } | null; spendLimit: { limit: string; used: string; resetsAt: string | null } | null };

export type UsageLimitsView =
  | { available: true; windows: UsageWindow[]; extra: ExtraUsage | null }
  | { available: false; reason: "no_subscription_limits" };

export type UsageLimitsState =
  | { state: "needs_login" }
  | { state: "not_installed" }
  | { state: "pending"; failedAt: string | null; failure: string | null }
  | { state: "read"; limits: UsageLimitsView; readAt: string; failedAt: string | null; failure: string | null };
