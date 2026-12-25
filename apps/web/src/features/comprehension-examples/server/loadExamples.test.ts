import { afterEach, describe, expect, it, vi } from "vitest";
import { loadExample, loadExampleList } from "./loadExamples";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/session", () => ({ getAuthSession: async () => session.current }));
vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NOT_FOUND"); },
  redirect: (path: string) => { throw new Error(`REDIRECT ${path}`); },
}));
vi.mock("@flow-dev/api/server", () => vi.importActual("../../../../../../packages/api/src/infra/comprehension/exampleReader"));

const signedIn = { user: { id: "u1" } };
const IDS = ["instruction-root-agents", "skill-flow-pull-request", "skill-layered-backend", "rule-code-standards", "rule-e2e-testing", "spec-session-task-selection", "task-token-usage", "review-work-machines", "qa-execution-review"];

afterEach(() => { vi.unstubAllEnvs(); session.current = null; });

describe("loadExamples", () => {
  it("MC V-10i responde não encontrado em produção, com e sem sessão", async () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const current of [null, signedIn]) {
      session.current = current;
      await expect(loadExampleList()).rejects.toThrow("NOT_FOUND");
      await expect(loadExample("rule-code-standards")).rejects.toThrow("NOT_FOUND");
    }
  });

  it("MC V-10i responde não encontrado para um id desconhecido", async () => {
    session.current = signedIn;
    await expect(loadExample("inexistente")).rejects.toThrow("NOT_FOUND");
    await expect(loadExample("../skill-human")).rejects.toThrow("NOT_FOUND");
  });

  it("MC V-10j manda ao login quem não entrou", async () => {
    await expect(loadExampleList()).rejects.toThrow("REDIRECT /login");
    await expect(loadExample("rule-code-standards")).rejects.toThrow("REDIRECT /login");
  });

  it("MC V-10j lista os nove exemplos e abre um deles para quem entrou", async () => {
    session.current = signedIn;
    expect((await loadExampleList()).map((example) => example.id)).toEqual(IDS);
    const example = await loadExample("rule-code-standards");
    expect(example.document).toBe(".agents/rules/code-standards.md");
    expect(example.content.sections.length).toBeGreaterThan(0);
  });
});
