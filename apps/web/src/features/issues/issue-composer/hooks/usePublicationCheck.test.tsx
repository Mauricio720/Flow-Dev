import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { serveTask, taskApi } from "@/test/taskApi";
import { P, T, detailOf, loadOf, summaryOf, taskRejection } from "@/test/tasks";
import { renderWorkspace } from "@/test/workspaceHarness";

const UNCERTAIN = detailOf({ task: summaryOf({ status: "publication_uncertain", version: 9 }) });

async function check() {
  serveTask(UNCERTAIN);
  renderWorkspace(loadOf(UNCERTAIN));
  await userEvent.click(screen.getByRole("button", { name: "Verificar agora" }));
}

describe("usePublicationCheck", () => {
  it("asks the server to look for the Issue and says when it is still unknown", async () => {
    taskApi.reconcilePublication.mutate.mockResolvedValue({ status: "publication_uncertain" });
    await check();
    expect(taskApi.reconcilePublication.mutate).toHaveBeenCalledExactlyOnceWith({ projectId: P, taskId: T, expectedVersion: 9, requestKey: expect.any(String) });
    expect(await screen.findByText(/A Issue ainda não apareceu no GitHub/)).toBeTruthy();
  });

  it("explains a failed lookup and lets the author try again", async () => {
    taskApi.reconcilePublication.mutate.mockRejectedValue(taskRejection("TOO_MANY_REQUESTS", "provider_rate_limited"));
    await check();
    expect(await screen.findByText(/O GitHub limitou as consultas/)).toBeTruthy();
    expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Verificar agora" })).disabled).toBe(false);
  });

  it("offers the draft again when the Issue was never created", async () => {
    taskApi.reconcilePublication.mutate.mockImplementation(async () => {
      serveTask(detailOf({ task: summaryOf({ version: 10 }), lastError: { reason: "publication_not_created" } }));
      return { status: "draft_ready" };
    });
    await check();
    expect(await screen.findByRole("button", { name: "Revisar publicação" })).toBeTruthy();
    expect(screen.getByText(/A Issue não chegou a ser criada no GitHub/)).toBeTruthy();
  });
});
