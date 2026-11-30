import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MermaidBlock } from "./MermaidBlock";
import { QaMarkdownView } from "./QaMarkdownView";

const mermaidDouble = vi.hoisted(() => ({ initialize: vi.fn(), render: vi.fn() }));

vi.mock("mermaid", () => ({ default: { initialize: mermaidDouble.initialize, render: mermaidDouble.render } }));

const FLOW = "flowchart TD\n  A --> B";
const SAFE_SVG = '<svg xmlns="http://www.w3.org/2000/svg"><g><text>Início</text></g></svg>';
const HOSTILE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)"><text onclick="alert(2)">Link</text></a><foreignObject><div>html</div></foreignObject><text>Dentro</text></svg>';

beforeEach(() => {
  mermaidDouble.render.mockReset().mockResolvedValue({ svg: SAFE_SVG });
});

describe("MermaidBlock", () => {
  it("V-09i draws the diagram on the client in strict mode without HTML labels", async () => {
    render(<MermaidBlock code={FLOW} documentName="login.md" />);
    expect(await screen.findByRole("img", { name: "Fluxograma de login.md" })).toBeTruthy();
    expect(mermaidDouble.render).toHaveBeenCalledWith(expect.stringMatching(/^qa-diagram-/), FLOW);
    expect(mermaidDouble.initialize).toHaveBeenCalledWith(expect.objectContaining({ securityLevel: "strict", htmlLabels: false, flowchart: { htmlLabels: false } }));
  });

  it("V-09j keeps the code available when drawing fails and says so", async () => {
    mermaidDouble.render.mockRejectedValue(new Error("Parse error"));
    render(<MermaidBlock code="flowchart TD\n A -->" documentName="roteiro.md" />);
    expect(await screen.findByText(/Não foi possível desenhar o fluxograma/)).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText(/flowchart TD/).closest("details")?.open).toBe(true);
  });

  it("V-09j labels the diagram for screen readers and describes it with its code", async () => {
    render(<MermaidBlock code={FLOW} documentName="jornada.md" />);
    const diagram = await screen.findByRole("img", { name: "Fluxograma de jornada.md" });
    const code = document.getElementById(diagram.getAttribute("aria-describedby") ?? "");
    expect(code?.textContent).toBe(FLOW);
  });

  it("V-09k removes scripts, links, handlers and HTML labels from hostile output", async () => {
    mermaidDouble.render.mockResolvedValue({ svg: HOSTILE_SVG });
    render(<MermaidBlock code={FLOW} documentName="x.md" />);
    const diagram = await screen.findByRole("img");
    expect(diagram.innerHTML).toContain("Dentro");
    expect(diagram.querySelector("script, a, foreignObject, div")).toBeNull();
    expect(diagram.innerHTML).not.toMatch(/onload|onclick|javascript:/i);
  });
});

describe("QaMarkdownView", () => {
  it("V-09i draws mermaid blocks in place and keeps the rest of the document", async () => {
    render(<QaMarkdownView documentName="plano.md" reportPath="docs/qa/plano.md" round={1} images={[]} source={`# Plano\n\n\`\`\`mermaid\n${FLOW}\n\`\`\`\n\nDepois do fluxograma`} />);
    expect(await screen.findByRole("img", { name: "Fluxograma de plano.md" })).toBeTruthy();
    expect(screen.getByText("Depois do fluxograma")).toBeTruthy();
  });

  it("V-09j keeps the rest of the document when a diagram fails", async () => {
    mermaidDouble.render.mockRejectedValue(new Error("boom"));
    render(<QaMarkdownView documentName="plano.md" reportPath="docs/qa/plano.md" round={1} images={[]} source={`Antes\n\n\`\`\`mermaid\nnada válido\n\`\`\`\n\nDepois`} />);
    expect(await screen.findByText(/Não foi possível desenhar/)).toBeTruthy();
    expect(screen.getByText("Antes")).toBeTruthy();
    expect(screen.getByText("Depois")).toBeTruthy();
  });

  it("V-09i only loads the diagram library when the document has a diagram", async () => {
    vi.resetModules();
    mermaidDouble.initialize.mockClear();
    mermaidDouble.render.mockClear();
    const { QaMarkdownView: FreshView } = await import("./QaMarkdownView");
    const plain = render(<FreshView documentName="a.md" reportPath="docs/qa/a.md" round={1} images={[]} source="# Só texto" />);
    expect(screen.getByText("Só texto")).toBeTruthy();
    expect(mermaidDouble.initialize).not.toHaveBeenCalled();
    expect(mermaidDouble.render).not.toHaveBeenCalled();
    plain.unmount();
    render(<FreshView documentName="a.md" reportPath="docs/qa/a.md" round={1} images={[]} source={`\`\`\`mermaid\n${FLOW}\n\`\`\``} />);
    await screen.findByRole("img");
    expect(mermaidDouble.initialize).toHaveBeenCalledTimes(1);
    expect(mermaidDouble.render).toHaveBeenCalledTimes(1);
  });
});

