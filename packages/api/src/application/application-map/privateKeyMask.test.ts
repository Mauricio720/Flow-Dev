import { describe, expect, it } from "vitest";
import { REMOVED_SECRET } from "./maskRegions";
import { maskPrivateKeys } from "./privateKeyMask";
import { maskProjectAnswer, maskProjectText } from "./projectTextMask";

const BODY = ["MIIEvQIBADANBgkqhkiG9w0BAQEFAASC", "BKcwggSjAgEAAoIBAQC7VJTUt9Us8cKj", "c2VncmVkbw=="];
const key = (type: string, end = type) => [`-----BEGIN ${type}-----`, ...BODY, `-----END ${end}-----`].join("\n");
const removed = (lines: number) => Array(lines).fill(REMOVED_SECRET).join("\n");

describe("private key mask", () => {
  it.each(["PRIVATE KEY", "RSA PRIVATE KEY", "EC PRIVATE KEY", "DSA PRIVATE KEY", "OPENSSH PRIVATE KEY", "ENCRYPTED PRIVATE KEY", "PGP PRIVATE KEY BLOCK"])("hides a whole %s and keeps every line number", (type) => {
    expect(maskPrivateKeys(`antes\n${key(type)}\ndepois`)).toBe(`antes\n${removed(5)}\ndepois`);
  });

  it("hides SSH2 keys, Windows line endings and encryption headers", () => {
    const text = ["---- BEGIN SSH2 ENCRYPTED PRIVATE KEY ----", "Proc-Type: 4,ENCRYPTED", "", ...BODY, "---- END SSH2 ENCRYPTED PRIVATE KEY ----", "fim"].join("\r\n");
    expect(maskPrivateKeys(text)).toBe([REMOVED_SECRET, REMOVED_SECRET, "", ...Array(4).fill(REMOVED_SECRET), "fim"].join("\r\n"));
  });

  it("hides a key without its end and stops at the next code line", () => {
    const text = ["-----BEGIN RSA PRIVATE KEY-----", "DEK-Info: AES-128-CBC,ABC", "", ...BODY, "export const port = 3000;"].join("\n");
    expect(maskPrivateKeys(text)).toBe([REMOVED_SECRET, REMOVED_SECRET, "", removed(3), "export const port = 3000;"].join("\n"));
  });

  it("hides a key without its beginning and keeps the code before it", () => {
    const text = ["export const port = 3000;", ...BODY, "-----END PRIVATE KEY-----", "fim"].join("\n");
    expect(maskPrivateKeys(text)).toBe(["export const port = 3000;", removed(4), "fim"].join("\n"));
  });

  it("hides escaped and concatenated keys without their end", () => {
    const escaped = `{ "chave": "-----BEGIN PRIVATE KEY-----\\n${BODY.join("\\n")}`;
    const joined = ['const chave = "-----BEGIN PRIVATE KEY-----\\n" +', ...BODY.map((line) => `  "${line}\\n" +`), "listen();"].join("\n");
    for (const text of [escaped, joined]) for (const line of BODY) expect(maskPrivateKeys(text)).not.toContain(line);
    expect(maskPrivateKeys(joined)).toMatch(/listen\(\);$/u);
  });

  it("hides two keys and keeps the text between them", () => {
    expect(maskPrivateKeys(`${key("PRIVATE KEY")}\nmeio\n${key("EC PRIVATE KEY")}`)).toBe(`${removed(5)}\nmeio\n${removed(5)}`);
  });

  it.each(["", "\n\n", "A chave privada fica fora do projeto.", "import { a } from 'b';\nreturn\n", key("PUBLIC KEY"), key("CERTIFICATE")])("keeps text without a private key as it was: %j", (text) => {
    expect(maskPrivateKeys(text)).toBe(text);
  });

  it("does not mask an answer twice and still masks new values in it", () => {
    const once = maskProjectText(`password = "abc123"\n${key("PRIVATE KEY")}\nport = 3000`);
    expect(once).toBe(`password = ${REMOVED_SECRET}\n${removed(5)}\nport = 3000`);
    expect(maskProjectAnswer(once)).toBe(once);
    expect(maskProjectAnswer(`${once}\nsenha = "outra"`)).toBe(`${once}\nsenha = ${REMOVED_SECRET}`);
  });

  it.each(["-----BEGIN PRIVATE KEY-----", "-----END PRIVATE KEY-----", "-----BEGIN PRIVATE KEY-----\n", "-----END PRIVATE KEY-----\nAAAA\n", "const a = 1;\n"])("masks a one-mebibyte file of %j without growing by item", (piece) => {
    const text = piece.repeat(Math.ceil(1024 * 1024 / piece.length));
    const startedAt = performance.now();
    maskProjectText(text);
    expect(performance.now() - startedAt).toBeLessThan(2_000);
  });
});
