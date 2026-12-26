import { renderArtifactMarkdown } from "../artifactMarkdown";
import { READING_FRAME } from "../markdownFrame";

export function ReviewMarkdown({ source }: { source: string }) {
  return <div className={READING_FRAME} dangerouslySetInnerHTML={{ __html: renderArtifactMarkdown(source) }} />;
}
