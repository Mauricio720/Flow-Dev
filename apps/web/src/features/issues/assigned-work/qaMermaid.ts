import DOMPurify from "dompurify";

const SVG_CONFIG = { USE_PROFILES: { svg: true, svgFilters: true }, FORBID_TAGS: ["script", "foreignObject", "a", "iframe", "object", "embed"], FORBID_ATTR: ["href", "xlink:href", "target"] };
const MERMAID_CONFIG = { startOnLoad: false, securityLevel: "strict", htmlLabels: false, flowchart: { htmlLabels: false } } as const;
const DIAGRAM_ID_PREFIX = "qa-diagram-";

let diagramCounter = 0;
let initialized = false;

export const sanitizeDiagramSvg = (svg: string) => DOMPurify.sanitize(svg, SVG_CONFIG);

async function loadMermaid() {
  const { default: mermaid } = await import("mermaid");
  if (!initialized) {
    mermaid.initialize(MERMAID_CONFIG);
    initialized = true;
  }
  return mermaid;
}

export async function drawDiagram(code: string): Promise<string> {
  const mermaid = await loadMermaid();
  diagramCounter += 1;
  const id = `${DIAGRAM_ID_PREFIX}${diagramCounter}`;
  try {
    const { svg } = await mermaid.render(id, code);
    return sanitizeDiagramSvg(svg);
  } finally {
    document.getElementById(`d${id}`)?.remove();
  }
}
