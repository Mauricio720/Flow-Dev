"use client";

import Link from "next/link";
import { UsageLimitBars } from "@/components/shared/UsageLimitBars";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import { AI_ACCOUNTS_PATH } from "@/lib/navigation/accountRoutes";
import { cn } from "@/lib/utils";
import type { SidebarLimitsState } from "../hooks/useSidebarLimits";
import { MANAGE_ACCOUNTS_LABEL, SIDEBAR_ACCOUNTS_LABEL, SIDEBAR_LIMITS_FAILED, SIDEBAR_LIMITS_HEADING, sidebarLimits, type SidebarLimit } from "../sidebarLimitsModel";

const PROVIDER_BACKGROUND: Record<SidebarLimit["provider"], string> = { claude: "bg-provider-claude-wash", codex: "bg-provider-codex-wash" };

function AccountLimits({ provider, name, state }: SidebarLimit) {
  const now = new Date();
  const { note, windows, failure } = usageLimitsParts(state, now);
  return (
    <li aria-label={name} className={cn("space-y-2.5 rounded-lg border border-line p-3 text-xs leading-4 text-ink-2 [overflow-wrap:anywhere]", PROVIDER_BACKGROUND[provider])}>
      <p className="font-medium text-ink">{name}</p>
      {note && <p>{note}</p>}
      <UsageLimitBars windows={windows} now={now} className="grid-cols-1 gap-y-3" />
      {failure && <p className="text-state-attention-ink">{failure}</p>}
    </li>
  );
}

export function SidebarLimits({ state }: { state: SidebarLimitsState }) {
  const unread = state.failed && !state.limits;
  return (
    <section aria-label={SIDEBAR_LIMITS_HEADING} className="flex shrink-0 grow flex-col border-t border-line pt-3">
      <div className="flex items-baseline justify-between gap-2 px-1 pb-2">
        <h2 className="text-xs font-medium text-ink-3">{SIDEBAR_LIMITS_HEADING}</h2>
        <Link href={AI_ACCOUNTS_PATH} className="text-xs text-project-ink underline">{MANAGE_ACCOUNTS_LABEL}</Link>
      </div>
      {unread ? <p className="px-1 text-xs leading-4 text-ink-2">{SIDEBAR_LIMITS_FAILED}</p> : (
        <ul aria-label={SIDEBAR_ACCOUNTS_LABEL} className="space-y-3 pb-1">
          {sidebarLimits(state).map((item) => <AccountLimits key={item.id} {...item} />)}
        </ul>
      )}
    </section>
  );
}
