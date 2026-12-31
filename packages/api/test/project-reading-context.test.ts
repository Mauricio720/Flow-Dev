import { describe, expect, it } from "vitest";
import { mapChatRequests } from "../src/infra/database/schema";
import { COMMIT, changes, consultProject, readEntity, readFile, readingWorld, startReading } from "./project-reading-support";

const HIDDEN_PATHS = [".env", "config/.secrets/chave.ts", "certs/server.pem"];

describe("project reading context", () => {
  it("CA-02 offers only repository consultation tools and pins every read to one commit", async () => {
    const tools: string[] = [];
    const { world, worker, github, requests } = await readingWorld({ answer: (request) => consultProject(request, async (client) => {
      tools.push(...(await client.listTools()).tools.map((tool) => tool.name));
      await readFile(client, "src/web/page.tsx");
      await client.callTool({ name: "searchProject", arguments: { query: "server" } });
      return changes([]);
    }) });
    await startReading(world);
    await worker.tick();
    expect(tools).toEqual(["searchProject", "readProjectFile"]);
    expect(requests[0]!.prompt).toContain(COMMIT);
    const urls = github.mock.calls.map(([url]) => String(url));
    expect(urls.filter((url) => url.includes("/commits/"))).toEqual(["https://api.github.com/repos/acme/private/commits/main"]);
    const reads = urls.filter((url) => url.includes("/contents/"));
    expect(reads.length).toBeGreaterThanOrEqual(2);
    expect(reads.every((url) => url.startsWith("https://api.github.com/repos/acme/private/") && url.endsWith(`?ref=${COMMIT}`))).toBe(true);
    expect(github.mock.calls.every(([, init]) => (init?.headers as Record<string, string>).authorization === "Bearer access_test")).toBe(true);
    expect(github.mock.calls.every(([, init]) => (init?.method ?? "GET") === "GET")).toBe(true);
  });

  it("CA-02 keeps hidden and key files away from the agent", async () => {
    const answers: string[] = [];
    const { world, worker, github, requests } = await readingWorld({ answer: (request) => consultProject(request, async (client) => {
      for (const path of HIDDEN_PATHS) answers.push(await readFile(client, path));
      return changes([]);
    }) });
    await startReading(world);
    await worker.tick();
    expect(answers.map((answer) => JSON.parse(answer).status)).toEqual(["unavailable", "unavailable", "unavailable"]);
    for (const path of HIDDEN_PATHS) expect(requests[0]!.prompt).not.toContain(path);
    expect(github.mock.calls.some(([url]) => String(url).includes("/contents/"))).toBe(false);
  });

  it("CA-02 masks values with a secret format before they reach the agent", async () => {
    let content = "";
    const { world, worker } = await readingWorld({ answer: (request) => consultProject(request, async (client) => { content = await readFile(client, "src/api/server.ts"); return changes([]); }) });
    await startReading(world);
    await worker.tick();
    expect(content).toContain("export const port = 3000");
    expect(content).toContain("[segredo removido]");
    expect(content).not.toContain("segredo-do-banco");
  });

  it("CA-02 closes the consultation when the reading ends", async () => {
    const { world, worker, requests } = await readingWorld({ answer: () => changes([readEntity("api")]) });
    await startReading(world);
    await worker.tick();
    await expect(consultProject(requests[0]!, (client) => client.listTools())).rejects.toThrow();
  });

  it("CA-02 fails without calling the agent when the person has no GitHub access of their own", async () => {
    const { world, worker, requests } = await readingWorld();
    await startReading(world);
    world.state.fetcher.mockImplementation(async () => Response.json({ data: { node: null } }));
    await worker.tick();
    expect(requests).toEqual([]);
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "failed", reason: "access_lost" }]);
  });
});
