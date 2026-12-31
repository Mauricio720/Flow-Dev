import { EMPTY_HINT, EMPTY_TITLE, EXAMPLES } from "./chatCopy";

export function ChatExamples({ onPick }: { onPick: (example: string) => void }) {
  return (
    <section aria-label={EMPTY_TITLE} className="space-y-2 rounded-xl border border-dashed border-line p-4">
      <h3 className="text-sm font-semibold text-ink">{EMPTY_TITLE}</h3>
      <p className="text-xs text-ink-2">{EMPTY_HINT}</p>
      <ul className="space-y-2">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <button type="button" onClick={() => onPick(example)} className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-left text-sm text-ink-2 hover:border-ink-3 hover:text-ink">{example}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
