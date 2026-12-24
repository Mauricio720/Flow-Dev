import { describe, expect, it } from "vitest";
import { isUsageLimitNote, usageLimitNote, usageLimitResetTime } from "./usageLimitNote";

describe("usage limit note", () => {
  it.each([
    ["You've hit your 5-hour limit · resets 8:30pm (America/Sao_Paulo)", "20:30"],
    ["You've hit your limit · resets 12am (America/Sao_Paulo)", "00:00"],
    ["You've hit your usage limit. Upgrade to Pro or try again at 9:05 AM.", "09:05"],
    ["Usage limit reached, resets 14:15", "14:15"],
  ])("reads the reset time from %s", (detail, expected) => {
    expect(usageLimitResetTime(detail)).toBe(expected);
  });

  it("leaves the time out when the agent does not give one", () => {
    expect(usageLimitResetTime("You've hit your weekly limit · resets Dec 7, 3pm")).toBeNull();
    expect(usageLimitNote("Pessoal", "You've hit your usage limit")).toBe("Limite de uso da conta Pessoal atingido");
  });

  it("says when the account is free again and what to do", () => {
    const note = usageLimitNote("CLAUDE DEV", "You've hit your 5-hour limit · resets 8:30pm (America/Sao_Paulo)");
    expect(note).toBe("Limite de uso da conta CLAUDE DEV atingido. Libera às 20:30; tente de novo depois disso ou use outra conta.");
    expect(isUsageLimitNote(note)).toBe(true);
    expect(isUsageLimitNote("Sessão interrompida às 17:44. Envie uma mensagem para retomar.")).toBe(false);
  });

  it("V-08a adds the sentence about the other accounts of the provider", () => {
    const withReset = usageLimitNote("Pessoal", "resets 8:30pm", "claude");
    expect(withReset).toBe("Limite de uso da conta Pessoal atingido. Libera às 20:30; tente de novo depois disso ou use outra conta. Nenhuma outra conta do Claude Code tem limite disponível.");
    expect(usageLimitNote("login padrão", undefined, "codex")).toBe("Limite de uso da conta login padrão atingido. Nenhuma outra conta do Codex tem limite disponível.");
    expect(isUsageLimitNote(withReset)).toBe(true);
  });
});
