import type { ComprehensionExample } from "@flow-dev/api";
import Link from "next/link";
import { EXPERIENCE_LABEL, ExperienceSections, SourceFiles } from "@/features/comprehension";
import { BACK_TO_EXAMPLES, EXAMPLES_PATH } from "../exampleCopy";
import { exampleSections } from "../exampleSections";
import { ExampleIdentity } from "./ExampleIdentity";

export function ExampleView({ example }: { example: ComprehensionExample }) {
  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <Link href={EXAMPLES_PATH} className="text-sm text-ink-2 underline">{BACK_TO_EXAMPLES}</Link>
      <ExampleIdentity example={example} />
      <section aria-label={EXPERIENCE_LABEL} className="min-w-0">
        <ExperienceSections {...exampleSections(example)} />
      </section>
      <div className="max-w-3xl">
        <SourceFiles files={example.files} open={false} />
      </div>
    </main>
  );
}
