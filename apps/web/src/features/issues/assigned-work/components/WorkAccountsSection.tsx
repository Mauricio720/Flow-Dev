"use client";

import type { ReactNode } from "react";
import { useAccountFailover } from "../hooks/useAccountFailover";
import { useWorkAccountLimits } from "../hooks/useWorkAccountLimits";
import type { WorkAccountsState } from "../hooks/useWorkAccounts";
import { useWorkAccountsContext } from "../workAccountsContext";
import type { WorkAccounts } from "../workAccountsContract";
import { PROVIDERS, SAVING_CHOICE_NOTE, WORK_ACCOUNTS_HEADING, WORK_ACCOUNTS_INTRO, WORK_ACCOUNTS_SECTION_ID } from "../workAccountsCopy";
import { AccountFailoverSwitch } from "./AccountFailoverSwitch";
import { WorkAccountLimitsSummary } from "./WorkAccountLimitsSummary";
import { WorkAccountSelect } from "./WorkAccountSelect";

const HEADING_ID = `${WORK_ACCOUNTS_SECTION_ID}-titulo`;
type Props = { taskId?: string; viewerCanOperate?: boolean };

function WorkAccountFields({ accounts, data }: { accounts: WorkAccountsState; data: WorkAccounts }) {
  const limits = useWorkAccountLimits(accounts.taskId, data.version);
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      {PROVIDERS.map((provider) => (
        <WorkAccountSelect key={provider} provider={provider} choice={accounts.choiceOf(provider)} options={data.options[provider]} disabled={accounts.saving !== null} onChoose={(accountId) => void accounts.choose(provider, accountId)}>
          {limits && <WorkAccountLimitsSummary provider={provider} state={limits[provider]} />}
        </WorkAccountSelect>
      ))}
    </div>
  );
}

function SectionFrame({ children }: { children: ReactNode }) {
  return (
    <section id={WORK_ACCOUNTS_SECTION_ID} aria-labelledby={HEADING_ID} className="flex flex-col gap-4 rounded-xl border border-line bg-raised p-5">
      <div className="space-y-1">
        <h2 id={HEADING_ID} className="text-[15px] font-semibold">{WORK_ACCOUNTS_HEADING}</h2>
        <p className="text-sm leading-6 text-ink-2">{WORK_ACCOUNTS_INTRO}</p>
      </div>
      {children}
    </section>
  );
}

function OperatorSection({ accounts, data }: { accounts: WorkAccountsState; data: WorkAccounts }) {
  const failover = useAccountFailover(accounts.taskId);
  return (
    <SectionFrame>
      <WorkAccountFields accounts={accounts} data={data} />
      <AccountFailoverSwitch taskId={accounts.taskId} failover={failover} />
      {accounts.saving && <p role="status" className="text-sm text-ink-2">{SAVING_CHOICE_NOTE}</p>}
      {accounts.message && <p role="alert" className="text-sm text-destructive">{accounts.message}</p>}
    </SectionFrame>
  );
}

function ReaderSection({ taskId }: { taskId: string }) {
  const failover = useAccountFailover(taskId);
  if (!failover.state) return null;
  return <SectionFrame><AccountFailoverSwitch taskId={taskId} failover={failover} /></SectionFrame>;
}

export function WorkAccountsSection({ taskId, viewerCanOperate = true }: Props) {
  const accounts = useWorkAccountsContext();
  if (accounts?.data) return <OperatorSection accounts={accounts} data={accounts.data} />;
  return viewerCanOperate || !taskId ? null : <ReaderSection taskId={taskId} />;
}
