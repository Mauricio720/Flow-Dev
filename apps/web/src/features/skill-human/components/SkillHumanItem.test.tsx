import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { comprehensionView } from "@/test/comprehensionView";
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
});
