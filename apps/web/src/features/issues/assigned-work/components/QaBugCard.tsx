import { impactLabel, statusLabel } from "../qaBugModel";
import type { QaBug } from "../qaContract";
import { QA_BUG_PERSONA_LABEL, QA_BUG_STEP_LABEL, QA_BUG_UNAVAILABLE, qaBugRounds } from "../qaCopy";
import { QaBugDetails } from "./QaBugDetails";

const CARD_FRAME = "rounded-xl border border-line bg-raised";
const HEADER_FRAME = "space-y-1 px-4 py-3";

function BugHeader({ bug }: { bug: QaBug }) {
  const badges = [statusLabel(bug.status), impactLabel(bug.impact)].filter((label) => label !== null);
  return (
    <>
      <span className="text-sm font-medium text-ink [overflow-wrap:anywhere]">{bug.title}</span>
      <span className="flex flex-wrap gap-2 text-xs text-ink-2">{badges.map((label, index) => <span key={index} className="rounded-md border border-line px-2 py-0.5">{label}</span>)}</span>
      {bug.persona ? <span className="block text-xs text-ink-2">{QA_BUG_PERSONA_LABEL}: {bug.persona}</span> : null}
      {bug.journeyStep ? <span className="block text-xs text-ink-2">{QA_BUG_STEP_LABEL}: {bug.journeyStep}</span> : null}
      <span className="block text-xs text-ink-3">{qaBugRounds(bug.foundInRound, bug.lastRound)}</span>
    </>
  );
}

export function QaBugCard({ bug }: { bug: QaBug }) {
  if (!bug.available) {
    return (
      <article aria-label={bug.title} className={`${CARD_FRAME} ${HEADER_FRAME}`}>
        <BugHeader bug={bug} />
        <p className="text-sm text-ink-2">{QA_BUG_UNAVAILABLE}</p>
      </article>
    );
  }
  return (
    <details className={CARD_FRAME}>
      <summary className={`${HEADER_FRAME} cursor-pointer`}><BugHeader bug={bug} /></summary>
      <QaBugDetails bug={bug} />
    </details>
  );
}
