"use client";

import type { AccountUsageLimits, UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { PROVIDER_LABEL } from "../agentAccountStatusCopy";
import type { AgentAccountProvider } from "../types";
import { DEFAULT_LOGIN_TITLE } from "../usageLimitsCopy";
import { UsageLimitsPanel } from "./UsageLimitsPanel";

const HEADING_ID = "login-padrao-desta-maquina";
const PROVIDERS: AgentAccountProvider[] = ["claude", "codex"];
const READING: UsageLimitsState = { state: "pending", failedAt: null, failure: null };

export function DefaultLoginLimitsCard({ limits }: { limits?: AccountUsageLimits["defaultLogin"] }) {
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4 rounded-xl border border-line bg-raised px-5 py-4">
      <h2 id={HEADING_ID} className="text-[15px] font-semibold">{DEFAULT_LOGIN_TITLE}</h2>
      {PROVIDERS.map((provider) => (
        <div key={provider} role="group" aria-label={PROVIDER_LABEL[provider]} className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">{PROVIDER_LABEL[provider]}</h3>
          <UsageLimitsPanel state={limits?.[provider] ?? READING} />
        </div>
      ))}
    </section>
  );
}
