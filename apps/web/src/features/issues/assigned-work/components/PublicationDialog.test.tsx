import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { stageOf } from "@/test/publication";
import { mountPublication as mount, openPublishDialog, publicationBarRegion } from "@/test/publicationStage";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";

const REFUSED = "Não foi possível publicar agora. Tente de novo.";

beforeEach(() => {
  taskApi.review.get.query.mockResolvedValue({ agents: AGENTS } as never);
  taskApi.publication.start.mutate.mockReset().mockRejectedValue(new Error("falhou"));
});

describe("Publication dialog", () => {
  it("V-06h keeps the dialog open with the typed values and the error when the publication is refused", async () => {
    await mount(stageOf());
    const dialog = await openPublishDialog("Publicar");
    await userEvent.clear(within(dialog).getByLabelText("Base do PR"));
    await userEvent.type(within(dialog).getByLabelText("Base do PR"), "main");
    await userEvent.click(within(dialog).getByRole("button", { name: "Publicar" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe(REFUSED);
    expect(screen.getByRole("dialog", { name: "Publicar" })).toBe(dialog);
    expect((within(dialog).getByLabelText("Base do PR") as HTMLInputElement).value).toBe("main");
  });

  it("V-06h returns the focus to Publicar in the bar when Esc closes the dialog without publishing", async () => {
    await mount(stageOf());
    await openPublishDialog("Publicar");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Publicar" })).toBeNull();
    expect(taskApi.publication.start.mutate).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(within(publicationBarRegion()).getByRole("button", { name: "Publicar" })));
  });
});
