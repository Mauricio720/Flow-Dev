import { describe, expect, it } from "vitest";
import { maskSecrets } from "./secretMask";

describe("maskSecrets", () => {
  it("masks credentials before they can enter a source bundle", () => {
    const privateKey = "-----BEGIN PRIVATE KEY-----\nprivate-data\n-----END PRIVATE KEY-----";
    const result = maskSecrets(`${privateKey}\nghp_123456789012345678901234\npassword = \"abc123\"`);
    expect(result).toBe("[segredo removido]\n[segredo removido]\npassword = [segredo removido]");
    expect(result).not.toContain("private-data");
    expect(result).not.toContain("abc123");
  });

  it("preserves environment expressions and prose mentioning secret words", () => {
    expect(maskSecrets("password: process.env.X\nA senha fica fora do exemplo.\ntoken: string;"))
      .toBe("password: process.env.X\nA senha fica fora do exemplo.\ntoken: string;");
  });

  it("masks common password, secret, and token assignments", () => {
    const input = 'DB_PASSWORD=hunter2xyz\n"password": "abc123"\nsenha = "abc123"\nclientSecret: "abc123"\nAPI_TOKEN="abc123"';
    expect(maskSecrets(input)).toBe('DB_PASSWORD=[segredo removido]\n"password": [segredo removido]\nsenha = [segredo removido]\nclientSecret: [segredo removido]\nAPI_TOKEN=[segredo removido]');
  });

  it("masks compound secret keys and preserves code expressions and JSON keys", () => {
    const input = 'AWS_SECRET_ACCESS_KEY=abcd1234\nSECRET_KEY=abcd1234\nconst token = await getAccessToken();\ntoken: z.string()\ntoken: Token | null\n{"password": "abc123"}';
    expect(maskSecrets(input)).toBe('AWS_SECRET_ACCESS_KEY=[segredo removido]\nSECRET_KEY=[segredo removido]\nconst token = await getAccessToken();\ntoken: z.string()\ntoken: Token | null\n{"password": [segredo removido]}');
  });

  it("preserves union annotations, calls with quoted arguments, and numeric token counts", () => {
    const input = 'token: string | null\nconst token = headers.get("authorization")\ntoken_count: 5';
    expect(maskSecrets(input)).toBe(input);
  });

  it("masks unquoted credential values while preserving only safe annotations and measures", () => {
    const input = [
      "password: Hunter2xyz",
      "senha: Mudar123",
      "token: Xyz123abc",
      "API_KEY: ABCD1234EFGH",
      "password: 123456",
      "DB_PASSWORD: 90210",
      "password: P4ss|Word",
      "token: string | undefined",
      "token: Token | null",
      "token_count: 5",
    ].join("\n");
    const expected = [
      "password: [segredo removido]",
      "senha: [segredo removido]",
      "token: [segredo removido]",
      "API_KEY: [segredo removido]",
      "password: [segredo removido]",
      "DB_PASSWORD: [segredo removido]",
      "password: [segredo removido]",
      "token: string | undefined",
      "token: Token | null",
      "token_count: 5",
    ].join("\n");
    expect(maskSecrets(input)).toBe(expected);
  });
});
