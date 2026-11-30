import { Marked, type RendererObject, type Tokens } from "marked";
import type { QaImageView } from "./qaContract";
import { QA_IMAGE_FAILURE_LABEL, QA_IMAGE_ROUTE, QA_IMAGE_UNAVAILABLE, isRemoteImage, qaCaptureAlt, qaImageSourcePath } from "./qaImageSource";
import { escapeHtml, safeMarkdownRenderer, wrapTables } from "./markdownRenderers";

export type QaSegment = { kind: "html"; html: string } | { kind: "mermaid"; code: string };
export type QaMarkdownInput = { source: string; reportPath: string; round: number; images: QaImageView[] };

const MERMAID_LANGUAGE = "mermaid";
const MERMAID_MARKER = /<div data-qa-mermaid="(\d+)"><\/div>/;

function imageHtml(image: QaImageView | undefined, alt: string): string {
  if (!image) return escapeHtml(alt);
  if (image.failure) return `<span class="qa-image-missing">${escapeHtml(alt)} · ${QA_IMAGE_UNAVAILABLE}: ${QA_IMAGE_FAILURE_LABEL[image.failure]}</span>`;
  if (!image.imageId) return escapeHtml(alt);
  return `<img src="${QA_IMAGE_ROUTE}/${encodeURIComponent(image.imageId)}" alt="${escapeHtml(alt)}" loading="lazy">`;
}

function rendererOf(input: QaMarkdownInput, diagrams: string[]): RendererObject {
  const bySource = new Map(input.images.map((image) => [image.sourcePath, image]));
  let position = 0;
  return {
    ...safeMarkdownRenderer,
    image({ text, href }: Tokens.Image) {
      position += 1;
      const alt = text.trim() === "" ? qaCaptureAlt(position, input.round) : text;
      if (isRemoteImage(href)) return escapeHtml(alt);
      return imageHtml(bySource.get(qaImageSourcePath(input.reportPath, href)), alt);
    },
    code({ text, lang }: Tokens.Code) {
      if (lang?.trim() !== MERMAID_LANGUAGE) return false;
      diagrams.push(text);
      return `<div data-qa-mermaid="${diagrams.length - 1}"></div>`;
    },
  };
}

function segmentsOf(html: string, diagrams: string[]): QaSegment[] {
  const parts = html.split(new RegExp(MERMAID_MARKER, "g"));
  return parts.flatMap((part, index): QaSegment[] => {
    if (index % 2 === 1) return [{ kind: "mermaid", code: diagrams[Number(part)] ?? "" }];
    return part.trim() === "" ? [] : [{ kind: "html", html: wrapTables(part) }];
  });
}

export function renderQaMarkdown(input: QaMarkdownInput): QaSegment[] {
  const diagrams: string[] = [];
  const markdown = new Marked({ gfm: true, renderer: rendererOf(input, diagrams) });
  return segmentsOf(markdown.parse(input.source, { async: false }), diagrams);
}
