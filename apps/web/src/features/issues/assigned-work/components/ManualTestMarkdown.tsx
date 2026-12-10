import { renderArtifactMarkdown } from "../artifactMarkdown";
import { MANUAL_TEST_NOTHING } from "../manualTestCopy";
import { MARKDOWN_FRAME } from "../markdownFrame";

type Props = { title: string; body: string | undefined };

export function ManualTestSection({ title, body }: Props) {
  const text = body?.trim() ? body : MANUAL_TEST_NOTHING;
  return (
    <section className="space-y-2">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <div className={`max-w-[75ch] ${MARKDOWN_FRAME}`} dangerouslySetInnerHTML={{ __html: renderArtifactMarkdown(text) }} />
    </section>
  );
}
