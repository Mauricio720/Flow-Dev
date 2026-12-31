import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { describe, expect, it } from "vitest";
import { changes, consultProject, readFile, readingWorld, searchFiles, startReading } from "./project-reading-support";

const KEY_LINES = Array.from({ length: 30 }, (_, index) => `MIIEvQIBADANBgkqhkiG9w0BAQEFAASCB${String(index).padStart(3, "0")}`);
const KEY_FILE = ["porta = 3000", "-----BEGIN PRIVATE KEY-----", ...KEY_LINES, "-----END PRIVATE KEY-----", "fila = pedidos"].join("\n");
const COMPOSE_FILE = ["services:", "  api:", "    environment:", "      DATABASE_URL: postgres://app:Zx9secreta@db:5432/loja", "      GITLAB: glpat-Zx9secretaabcdefghij", "      DB_PASS: Zx9secreta", "    ports: ['3000:3000']"].join("\n");
const FILES = { "src/app.ts": "export const porta = 3000;\nexport const fila = 1;", "config/chave.txt": KEY_FILE, "config/senha.ts": 'const password =\n  "segredo-do-banco";\nexport const fila = 2;', "docker-compose.yml": COMPOSE_FILE };

async function consulted(consult: (client: Client) => Promise<string>) {
  let answer = "";
  const { world, worker } = await readingWorld({ files: FILES, answer: (request) => consultProject(request, async (client) => { answer = await consult(client); return changes([]); }) });
  await startReading(world);
  await worker.tick();
  return JSON.parse(answer) as { status: string; data: { content: string; matches: { path: string; line: number; excerpt: string }[] } };
}

describe("secrets in the project reading", () => {
  it.each([["the beginning", 1, 20], ["the middle", 10, 20], ["the end", 20, 34], ["the whole", 1, 34]])("CA-02 hides a private key when only %s is read", async (_, fromLine, toLine) => {
    const { status, data } = await consulted((client) => readFile(client, "config/chave.txt", { fromLine, toLine }));
    expect(status).toBe("done");
    expect(data.content).not.toContain("MIIEvQ");
    expect(data.content.split("\n")).toHaveLength(toLine - fromLine + 1);
    if (fromLine === 1) expect(data.content).toContain("1: porta = 3000");
    if (toLine === 34) expect(data.content).toContain("34: fila = pedidos");
  });

  it("CA-02 hides a private key from a search and keeps the lines around it", async () => {
    const key = await consulted((client) => searchFiles(client, `chave ${KEY_LINES[3]}`));
    expect(JSON.stringify(key.data.matches)).not.toContain("MIIEvQ");
    const around = await consulted((client) => searchFiles(client, "chave fila"));
    expect(around.data.matches).toMatchObject([{ path: "config/chave.txt", line: 34, excerpt: "fila = pedidos" }]);
  });

  it("CA-02 hides a value written on the line after its name", async () => {
    const { data } = await consulted((client) => readFile(client, "config/senha.ts"));
    expect(data.content).not.toContain("segredo-do-banco");
    expect(data.content).toContain("3: export const fila = 2;");
  });

  it("CA-02 hides connection passwords and tokens of a configuration file, keeping the services", async () => {
    const { data } = await consulted((client) => readFile(client, "docker-compose.yml"));
    expect(data.content).not.toContain("Zx9");
    expect(data.content).toContain("4:       DATABASE_URL: postgres://app:[segredo removido]@db:5432/loja");
    expect(data.content).toContain("7:     ports: ['3000:3000']");
    const found = await consulted((client) => searchFiles(client, "docker postgres"));
    expect(found.data.matches).toMatchObject([{ path: "docker-compose.yml", line: 4, excerpt: "DATABASE_URL: postgres://app:[segredo removido]@db:5432/loja" }]);
  });

  it("CA-02 keeps ordinary code as it is", async () => {
    const { data } = await consulted((client) => readFile(client, "src/app.ts"));
    expect(data.content).toBe("1: export const porta = 3000;\n2: export const fila = 1;");
  });
});
