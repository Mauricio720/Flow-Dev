import { describe, expect, it } from "vitest";
import { connectionFixture, entityFixture, mapFixture } from "@/test/applicationMap";
import { searchMapItems } from "./searchMapItems";

const REMOVED_AT = "2026-12-01T00:00:00.000Z";
const SHOP = mapFixture({
  entities: [
    entityFixture("notifications", { name: "Notificações", type: "worker", state: "identified" }),
    entityFixture("bank", { name: "Banco", type: "database", technology: "PostgreSQL" }),
    entityFixture("api", { name: "API" }),
    entityFixture("shop", { name: "Loja" }),
    entityFixture("inner-api", { name: "API", parentId: "shop" }),
    entityFixture("coupons", { name: "Cupons", removedAt: REMOVED_AT }),
  ],
  connections: [connectionFixture("api-bank", ["api", "bank"], { type: "writes" }), connectionFixture("gone", ["api", "shop"], { removedAt: REMOVED_AT })],
});

const namesFor = (text: string) => searchMapItems(SHOP, text).map((item) => item.name);

describe("searchMapItems", () => {
  it("V-10a ignores accents and case and matches by type and technology", () => {
    expect(namesFor("notificacoes")).toEqual(["Notificações"]);
    expect(namesFor("BAN")).toEqual(["Banco", "API → Banco"]);
    expect(namesFor("banco de dados")).toEqual(["Banco"]);
    expect(namesFor("postgres")).toEqual(["Banco"]);
    expect(namesFor("worker")).toEqual(["Notificações"]);
  });

  it("V-10b tells same-named items apart by path and shows a connection by its ends", () => {
    expect(searchMapItems(SHOP, "api").filter((item) => item.kind === "entity").map((item) => item.path)).toEqual(["System Design", "System Design / Loja"]);
    expect(searchMapItems(SHOP, "→")).toEqual([expect.objectContaining({ kind: "connection", itemId: "api-bank", name: "API → Banco", typeLabel: "Conexão · grava", path: "System Design" })]);
  });

  it("V-10c leaves removed entities and connections out", () => {
    expect(namesFor("cupons")).toEqual([]);
    expect(searchMapItems(SHOP, "→").map((item) => item.itemId)).toEqual(["api-bank"]);
    expect(namesFor("   ")).toEqual([]);
  });

  it("V-10d answers each keystroke within 100 ms with 300 entities and 600 connections", () => {
    const entities = Array.from({ length: 300 }, (_, index) => entityFixture(`e${index}`, { name: `Serviço ${index}`, parentId: index < 30 ? null : `e${index % 30}` }));
    const connections = Array.from({ length: 600 }, (_, index) => connectionFixture(`c${index}`, [`e${index % 300}`, `e${(index + 7) % 300}`]));
    const large = mapFixture({ entities, connections });
    for (const typed of ["s", "se", "ser", "serviço 2"]) {
      const startedAt = performance.now();
      expect(searchMapItems(large, typed).length).toBeGreaterThan(0);
      expect(performance.now() - startedAt).toBeLessThan(100);
    }
  });
});
