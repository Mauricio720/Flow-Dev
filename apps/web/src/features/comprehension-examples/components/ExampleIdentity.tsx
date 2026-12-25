import type { ExampleSummary } from "@flow-dev/api";
import { entryText, EXAMPLE_LABEL, FIELD_LABEL, IDENTITY_LABEL, PROFILE_LABEL } from "../exampleCopy";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" });

function fields(example: ExampleSummary) {
  return [
    { label: FIELD_LABEL.document, value: example.document },
    { label: FIELD_LABEL.commit, value: example.commit },
    { label: FIELD_LABEL.agent, value: example.agent },
    { label: FIELD_LABEL.model, value: example.model },
    { label: FIELD_LABEL.effort, value: example.effort },
    { label: FIELD_LABEL.date, value: dateFormat.format(new Date(example.generatedAt)) },
  ];
}

export function ExampleIdentity({ example }: { example: ExampleSummary }) {
  return (
    <section aria-label={IDENTITY_LABEL} className="space-y-3 rounded-xl border border-dashed border-ink-3 p-4">
      <h1 className="text-xl font-semibold text-ink">{EXAMPLE_LABEL}: {PROFILE_LABEL[example.profile]}</h1>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {fields(example).map((field) => (
          <div key={field.label} className="min-w-0">
            <dt className="text-xs text-ink-3">{field.label}</dt>
            <dd className="font-mono text-[13px] text-ink [overflow-wrap:anywhere]">{field.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm font-semibold text-ink-2">{entryText(example.hasProductEntry)}</p>
    </section>
  );
}
