import { MARKDOWN_FRAME } from "../markdownFrame";
import { renderQaMarkdown, type QaMarkdownInput } from "../qaMarkdown";
import { MermaidBlock } from "./MermaidBlock";

type Props = QaMarkdownInput & { documentName: string };

export function QaMarkdownView({ documentName, ...input }: Props) {
  const segments = renderQaMarkdown(input);
  return (
    <div className={`max-w-[75ch] ${MARKDOWN_FRAME}`}>
      {segments.map((segment, index) => segment.kind === "mermaid"
        ? <MermaidBlock key={index} code={segment.code} documentName={documentName} />
        : <div key={index} dangerouslySetInnerHTML={{ __html: segment.html }} />)}
    </div>
  );
}
