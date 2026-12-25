import { describe, expect, it } from "vitest";
import { checkScene } from "./checkScene";

describe("checkScene", () => {
  const files = [{ path: "guide.md", text: "A equipe deve revisar todos os dados antes de publicar." }];
  it("MC V-04a accepts seven consecutive source words and rejects eight", () => {
    expect(checkScene("Uma cena", "revisar todos os dados antes de publicar", files)).toBe(false);
    expect(checkScene("Uma cena", "equipe deve revisar todos os dados antes de", files)).toBe(true);
  });

  it("MC V-04b rejects paths, code, and masked secrets in either field", () => {
    expect(checkScene("Abrir apps/web/AGENTS.md", "Cena", [])).toBe(true);
    expect(checkScene("Cena", "const token = 'ghp_12345678901234567890'", [])).toBe(true);
  });

  it.each([
    "~/.ssh/config", "C:\\Users\\ana\\x", "apps\\web\\src", "“apps/web/src”", "[apps/web/src]",
    "caminho:apps/web/src", "apps/web/", "main.py", "script.sh", ".env", "./config", "https://x.com/a",
  ])("MC V-04b rejects scene unsafe value %s in both fields", (value) => {
    expect(checkScene(value, "Uma cena", [])).toBe(true);
    expect(checkScene("Uma finalidade", value, [])).toBe(true);
  });

  it.each(["Abra o AGENTS.md.", "leia main.py.", "foo.test.ts", "leia foo.test.ts.", "next.config.js", ".env.local", "/etc"])(
    "MC V-04b rejects file names with punctuation and absolute paths %s in both fields",
    (value) => {
      expect(checkScene(value, "Uma cena", [])).toBe(true);
      expect(checkScene("Uma finalidade", value, [])).toBe(true);
    },
  );

  it.each(["dia/noite", "claro/escuro", "24/7", "team/owner", "", "   "]) (
    "MC V-04b accepts ordinary slash phrase or empty input %s",
    (value) => {
      expect(checkScene(value, "Uma cena simples", [])).toBe(false);
      expect(checkScene("Uma finalidade", value, [])).toBe(false);
    },
  );

  it("MC V-04b accepts the ordinary conjunction 'e/ou'", () => {
    expect(checkScene("Descrever dia e/ou noite", "Uma cena simples", [])).toBe(false);
  });

  it.each(["1.5 metros de altura", "3.000 barcos", "0,5 litros", "A luz (dia/noite) muda"])(
    "MC V-04b accepts numeric separators and parenthesized slash phrases %s in both fields",
    (value) => {
      expect(checkScene(value, "Uma cena", [])).toBe(false);
      expect(checkScene("Uma finalidade", value, [])).toBe(false);
    },
  );
});
