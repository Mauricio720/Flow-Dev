import type { ComprehensionExample, ExampleSummary } from "@flow-dev/api";
import Link from "next/link";
import { entryText, examplePath, EXAMPLES_INTRO, EXAMPLES_TITLE, PROFILE_LABEL } from "../exampleCopy";
import { SimulatedStates } from "./SimulatedStates";

export function ExampleList({ examples, simulationBase }: { examples: ExampleSummary[]; simulationBase: ComprehensionExample | null }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-ink">{EXAMPLES_TITLE}</h1>
        <p className="text-sm text-ink-2">{EXAMPLES_INTRO}</p>
      </header>
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {examples.map((example) => (
          <li key={example.id} className="space-y-1 p-3">
            <Link href={examplePath(example.id)} className="block text-sm font-semibold text-ink underline [overflow-wrap:anywhere]">{PROFILE_LABEL[example.profile]}: {example.document}</Link>
            <p className="text-xs text-ink-3">{entryText(example.hasProductEntry)}</p>
          </li>
        ))}
      </ul>
      {simulationBase ? <SimulatedStates example={simulationBase} /> : null}
    </main>
  );
}
