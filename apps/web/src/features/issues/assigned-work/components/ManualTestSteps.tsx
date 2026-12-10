import { MANUAL_TEST_NO_PREPARE, MANUAL_TEST_STEPS_LABEL } from "../manualTestCopy";

type Props = { steps: string[] };

export function ManualTestSteps({ steps }: Props) {
  if (steps.length === 0) return <p className="text-sm text-ink-2">{MANUAL_TEST_NO_PREPARE}</p>;
  return (
    <ol aria-label={MANUAL_TEST_STEPS_LABEL} className="list-decimal space-y-1 pl-5 font-mono text-[13px] text-ink-2 [overflow-wrap:anywhere]">
      {steps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}
    </ol>
  );
}
