import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { stageOf } from "@/test/publication";
import { mountPublication, openPublishDialog, publicationBarRegion } from "@/test/publicationStage";
import { qaCycleOf } from "@/test/qa";
import { mountQa, qaBarRegion, serveQa } from "@/test/qaStage";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";

const cancelIn = async (name: string) => {
  await userEvent.click(within(screen.getByRole("dialog", { name })).getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog", { name })).toBeNull();
};
const expectFocusOn = (region: () => HTMLElement, name: string) => waitFor(() => expect(document.activeElement).toBe(within(region()).getByRole("button", { name })));
const openFromQaBar = async (name: string) => userEvent.click(await within(qaBarRegion()).findByRole("button", { name }));

beforeEach(() => {
  taskApi.qa.get.query.mockReset();
  taskApi.qa.start.mutate.mockReset();
  taskApi.qa.request.mutate.mockReset();
  taskApi.publication.start.mutate.mockReset();
  taskApi.review.get.query.mockResolvedValue({ agents: AGENTS } as never);
});

describe("Cancelar in the start dialogs", () => {
  it("returns the focus to Iniciar QA without calling the client", async () => {
    serveQa(null);
    mountQa();
    await openFromQaBar("Iniciar QA");
    await cancelIn("Iniciar QA");
    expect(taskApi.qa.start.mutate).not.toHaveBeenCalled();
    await expectFocusOn(qaBarRegion, "Iniciar QA");
  });

  it("returns the focus to Tentar de novo of the QA without calling the client", async () => {
    serveQa(qaCycleOf({ state: "failed", failure: "x" }));
    mountQa();
    await openFromQaBar("Tentar de novo");
    await cancelIn("Tentar de novo");
    expect(taskApi.qa.request.mutate).not.toHaveBeenCalled();
    await expectFocusOn(qaBarRegion, "Tentar de novo");
  });

  it("returns the focus to Publicar without calling the client", async () => {
    await mountPublication(stageOf());
    await openPublishDialog("Publicar");
    await cancelIn("Publicar");
    expect(taskApi.publication.start.mutate).not.toHaveBeenCalled();
    await expectFocusOn(publicationBarRegion, "Publicar");
  });
});
