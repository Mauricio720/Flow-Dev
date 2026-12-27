import type { Goal } from "@flow-dev/api";
import type { ModuleAccess } from "../../moduleContract";
import { GOAL_ANSWERS, GOAL_ANSWERS_LABEL, GOAL_NOT_STATED } from "../../stepCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";

type Props = { goal: Goal; label: string; access: ModuleAccess };

export function GoalAnswers({ goal, label, access }: Props) {
  return (
    <div className="space-y-6">
      <p className="max-w-[45ch] text-2xl leading-snug font-semibold text-balance text-ink [overflow-wrap:anywhere]">{goal.statement.text} <EvidenceButton label={label} unitIds={goal.statement.unitIds} access={access} /></p>
      <dl aria-label={GOAL_ANSWERS_LABEL} className="grid grid-cols-1 gap-x-8 gap-y-5 @2xl:grid-cols-2">
        {GOAL_ANSWERS.map(({ key, label: answerLabel }) => {
          const answer = goal[key];
          return (
            <div key={key} className="min-w-0 space-y-1 border-t border-line pt-3">
              <dt className="text-sm font-semibold text-ink-2">{answerLabel}</dt>
              <dd className="max-w-[65ch] text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">{answer ? <>{answer.text} <EvidenceButton label={answerLabel} unitIds={answer.unitIds} access={access} /></> : <span className="text-ink-2">{GOAL_NOT_STATED}</span>}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
