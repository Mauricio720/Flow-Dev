import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { comprehensionView, experienceView, requestView } from "@/test/comprehensionView";
import { trpcFailure } from "@/test/projects";
import { guideItem, readyCatalog } from "@/test/skillHuman";
import { SkillHumanItem } from "./SkillHumanItem";
import { SkillHumanList } from "./SkillHumanList";

function missingFailure() {
  const failure = trpcFailure("NOT_FOUND");
  Object.assign(failure.data!, { reason: "source_missing" });
  return failure;
}

describe("SkillHumanItem", () => {
  it("V-11s goes back to the refreshed list when the file no longer exists", async () => {
    vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView());
    vi.mocked(trpc.comprehension.generate.mutate).mockRejectedValue(missingFailure());
    render(<SkillHumanItem projectId="p1" itemKey="aXRlbQ" initial={{ kind: "loaded", catalog: readyCatalog({ skill: [guideItem({ name: "revisar" })] }) }} />);
    expect(screen.getByRole("heading", { level: 1, name: "revisar" }).textContent).toBe("revisar");
    await userEvent.setup().click(await screen.findByRole("button", { name: "Gerar" }));
    expect(useRouter().replace).toHaveBeenCalledExactlyOnceWith("/projects/p1/skill-human?ausente=1");
  });

  it("V-11s shows that the file is gone above the refreshed list", () => {
    render(<SkillHumanList projectId="p1" missing initial={{ kind: "loaded", catalog: readyCatalog({ skill: [guideItem({ name: "outra" })] }) }} />);
    expect(screen.getByRole("alert").textContent).toBe("Este arquivo não existe mais");
    expect(screen.getByRole("link", { name: "outra" }).getAttribute("href")).toBe("/projects/p1/skill-human/aXRlbQ");
  });

  it("CA-13 lists every item beside the open one, marks it and keeps the way back", async () => {
    vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView());
    const catalog = readyCatalog({ rule: [guideItem({ ref: "r1", name: "padroes", state: "ready" })], skill: [guideItem({ ref: "s1", name: "revisar" })] });
    render(<SkillHumanItem projectId="p1" itemKey="s1" initial={{ kind: "loaded", catalog }} />);
    const nav = within(screen.getByRole("navigation", { name: "Itens do Skill Human" }));
    expect(nav.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href"), link.getAttribute("aria-current")])).toEqual([
      ["padroesPronta", "/projects/p1/skill-human/r1", null],
      ["revisarSem experiência", "/projects/p1/skill-human/s1", "page"],
    ]);
    expect(screen.getByRole("link", { name: "Voltar para a lista" }).getAttribute("href")).toBe("/projects/p1/skill-human");
    expect(await screen.findByRole("button", { name: "Gerar" })).toBeTruthy();
  });

  describe("CA-13 state of the open item in the list beside", () => {
    const catalog = readyCatalog({ skill: [guideItem({ ref: "s1", name: "revisar" }), guideItem({ ref: "s2", name: "planejar" })] });
    const states = () => within(screen.getByRole("navigation", { name: "Itens do Skill Human" })).getAllByRole("link").map((link) => link.textContent);
    const show = () => render(<SkillHumanItem projectId="p1" itemKey="s1" initial={{ kind: "loaded", catalog }} />);

    it("follows the generation without touching the other items", async () => {
      vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView());
      show();
      const generate = await screen.findByRole("button", { name: "Gerar" });
      expect(states()).toEqual(["revisarSem experiência", "planejarSem experiência"]);
      vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView({ state: "generating", request: requestView() }));
      await userEvent.click(generate);
      await waitFor(() => expect(states()).toEqual(["revisarEm geração", "planejarSem experiência"]));
    });

    it.each([["ready", "Pronta"], ["outdated", "A fonte mudou"], ["failed", "Falhou"]] as const)("shows %s as read with the content", async (state, text) => {
      vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView({ state, experience: experienceView() }));
      show();
      await waitFor(() => expect(states()).toEqual([`revisar${text}`, "planejarSem experiência"]));
    });

    it("keeps the state of the catalog when the content cannot be read", async () => {
      vi.mocked(trpc.comprehension.view.query).mockRejectedValue(trpcFailure("INTERNAL_SERVER_ERROR"));
      show();
      await screen.findByRole("alert");
      expect(states()).toEqual(["revisarSem experiência", "planejarSem experiência"]);
    });
  });
});
