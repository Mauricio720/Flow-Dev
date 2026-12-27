"use client";

import Link from "next/link";
import { AppHeader } from "@/components/shared/AppHeader";
import { Button } from "@/components/ui/button";
import { PROJECTS_PATH } from "@/lib/navigation/projectRoutes";
import { AGENT_ACCOUNTS_HEADING, AGENT_ACCOUNTS_INTRO, BACK_TO_PROJECTS_LABEL } from "../agentAccountStatusCopy";
import { useAgentAccounts } from "../hooks/useAgentAccounts";
import { useUsageLimits } from "../hooks/useUsageLimits";
import type { AgentAccount } from "../types";
import { AgentAccountCreateForm } from "./AgentAccountCreateForm";
import { AgentAccountList } from "./AgentAccountList";
import { DefaultLoginLimitsCard } from "./DefaultLoginLimitsCard";

export function AgentAccountsPage({ initial }: { initial: AgentAccount[] }) {
  const state = useAgentAccounts(initial);
  const limits = useUsageLimits(state.accounts.map((account) => `${account.id}:${account.status}`).join());
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader actions={<Button variant="ghost" size="sm" asChild><Link href={PROJECTS_PATH}>{BACK_TO_PROJECTS_LABEL}</Link></Button>} />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-8 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em]">{AGENT_ACCOUNTS_HEADING}</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-ink-2">{AGENT_ACCOUNTS_INTRO}</p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0"><AgentAccountList accounts={state.accounts} limits={limits?.accounts} handlers={{ onChange: state.replace, onRemoved: state.drop }} /></div>
          <div className="flex min-w-0 flex-col gap-6">
            <AgentAccountCreateForm onCreated={state.add} />
            <DefaultLoginLimitsCard limits={limits?.defaultLogin} />
          </div>
        </div>
      </main>
    </div>
  );
}
