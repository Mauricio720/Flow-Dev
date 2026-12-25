import type { ComprehensionExample } from "@flow-dev/api";
import { ExperienceNotice, ExperienceSections } from "@/features/comprehension";
import { SIMULATED_INTRO, SIMULATED_LABEL, SIMULATED_TITLE } from "../exampleCopy";
import { simulatedStates } from "../simulatedStates";

export function SimulatedStates({ example }: { example: ComprehensionExample }) {
  return (
    <section aria-label={SIMULATED_TITLE} className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-[15px] font-semibold text-ink">{SIMULATED_TITLE}</h2>
        <p className="text-sm text-ink-2">{SIMULATED_INTRO}</p>
      </header>
      {simulatedStates(example).map((state) => (
        <article key={state.id} aria-label={state.title} className="min-w-0 space-y-3 rounded-xl border border-line p-4">
          <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            {state.title}
            <span className="rounded-full border border-dashed border-ink-3 px-2 py-0.5 text-xs font-normal text-ink-2">{SIMULATED_LABEL}</span>
          </h3>
          <ExperienceNotice origin={state.origin} />
          <ExperienceSections {...state.props} />
        </article>
      ))}
    </section>
  );
}
