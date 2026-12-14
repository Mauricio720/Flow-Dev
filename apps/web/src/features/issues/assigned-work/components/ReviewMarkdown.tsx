import { renderArtifactMarkdown } from "../artifactMarkdown";
import { MARKDOWN_FRAME } from "../markdownFrame";

export function ReviewMarkdown({ source }: { source: string }) {
  return <div className={`max-w-[75ch] ${MARKDOWN_FRAME}`} dangerouslySetInnerHTML={{ __html: renderArtifactMarkdown(source) }} />;
}
