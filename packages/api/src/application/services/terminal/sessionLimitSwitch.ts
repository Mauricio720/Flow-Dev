import { SWITCH_OLD_NOTE } from "../agent-accounts/accountSwitchCopy";
import type { AccountSwitchEffects } from "../agent-accounts/accountSwitchEffects";
import type { AccountSwitchService, PendingMessage } from "../agent-accounts/accountSwitchService";
import type { SuccessionOldStatus } from "../../database/dao/sessionSuccessionDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionLog } from "./sessionLog";
import { errorFields } from "./sessionLog";

export type LimitSwitchAttempt = { session: TerminalSessionRecord; oldStatus: SuccessionOldStatus; pendingMessage?: PendingMessage };
export type LimitSwitchResult = { handled: true } | { handled: false; noCandidate: boolean };

const NOT_HANDLED: LimitSwitchResult = { handled: false, noCandidate: false };

export class SessionLimitSwitch {
  constructor(private readonly deps: { switcher: Pick<AccountSwitchService, "onLimit">; effects: Pick<AccountSwitchEffects, "apply">; log: SessionLog }) {}

  async attempt(input: LimitSwitchAttempt): Promise<LimitSwitchResult> {
    const outcome = await this.deps.switcher.onLimit({ ...input, reason: SWITCH_OLD_NOTE }).catch((error) => this.failed(input.session.id, error));
    if (!outcome) return NOT_HANDLED;
    if (!outcome.switched) return outcome.reason === "already_switched" ? { handled: true } : { handled: false, noCandidate: outcome.reason === "no_candidate" };
    await this.deps.effects.apply(input.session, outcome).catch((error) => this.deps.log.error("switch_effects_failed", { sessionId: input.session.id, ...errorFields(error) }));
    return { handled: true };
  }

  private failed(sessionId: string, error: unknown) {
    this.deps.log.error("switch_failed", { sessionId, ...errorFields(error) });
    return null;
  }
}
