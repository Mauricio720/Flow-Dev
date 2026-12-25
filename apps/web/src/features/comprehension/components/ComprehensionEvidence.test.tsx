import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { reportV2 } from "@/test/comprehensionV2";
import { comprehensionView, experienceView, SOURCE_TEXT, sourceView } from "@/test/comprehensionView";
import { ComprehensionPanel } from "./ComprehensionPanel";

const EXCERPT = "Sempre leia a spec.";
const OLD_TEXT = "Regra antiga: leia o diff duas vezes.\n";

function location(text: string, excerpt: string) {
  const start = text.indexOf(excerpt);
  return reportV2({ locations: { u1: [{ path: "SKILL.md", start, end: start + excerpt.length }] } });
}

async function openEvidence(view: ReturnType<typeof comprehensionView>) {
  const user = userEvent.setup();
  render(<ComprehensionPanel projectId="p1" sourceType="project-guide" sourceRef="item-1" initial={view} />);
  await user.click(screen.getByRole("button", { name: "Evidências de Resumo" }));
  await user.click(screen.getByRole("button", { name: "Ver na fonte" }));
  return screen.getByRole("dialog");
}

describe("evidência no painel", () => {
  it("V-11g highlights only the first occurrence inside the panel", async () => {
    const dialog = await openEvidence(comprehensionView({ state: "ready", experience: experienceView({ report: location(SOURCE_TEXT, EXCERPT) }) }));
    const marks = dialog.querySelectorAll("mark");
    expect([...marks].map((mark) => mark.textContent)).toEqual([EXCERPT]);
    expect(marks[0]?.closest("div")?.textContent).toBe(`3${EXCERPT}`);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("V-11h highlights the excerpt in the text that generated an outdated experience", async () => {
    const experience = experienceView({ outdated: true, files: [{ path: "SKILL.md", text: OLD_TEXT }], report: location(OLD_TEXT, "leia o diff duas vezes") });
    const dialog = await openEvidence(comprehensionView({ state: "outdated", experience, source: sourceView({ files: [{ path: "SKILL.md", text: "Texto novo.\n" }] }) }));
    expect(dialog.querySelector("mark")?.textContent).toBe("leia o diff duas vezes");
    expect(within(dialog).queryByText("Texto novo.")).toBeNull();
  });

  it("V-11i shows scripts and HTML as text without creating elements", () => {
    const hostile = "<script>window.hacked = true</script>\n<img src=x onerror=alert(1)>";
    render(<ComprehensionPanel projectId="p1" sourceType="project-guide" sourceRef="item-1" initial={comprehensionView({ source: sourceView({ files: [{ path: "SKILL.md", text: hostile }] }) })} />);
    const source = screen.getByRole("region", { name: "Fonte" });
    expect(source.textContent).toContain("<script>window.hacked = true</script>");
    expect(source.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(source.querySelectorAll("script, img")).toHaveLength(0);
  });
});
