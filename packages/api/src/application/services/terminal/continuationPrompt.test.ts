import { describe, expect, it } from "vitest";
import { buildContinuationPrompt, CONTINUATION_MAX_CHARS, CONTINUATION_OMITTED_NOTICE, formatTranscript, type ContinuationEntry } from "./continuationPrompt";
import { CONTINUATION_INSTRUCTION } from "./continuationPromptCopy";

const ORIGINAL = "Implemente a Issue #52";

describe("buildContinuationPrompt", () => {
  it("V-06a keeps the question, the answer and the instruction in order", () => {
    const transcript: ContinuationEntry[] = [{ speaker: "question", text: "Como ligar a troca?" }, { speaker: "answer", text: "Opt-in por trabalho" }];
    const prompt = buildContinuationPrompt({ originalPrompt: ORIGINAL, transcript });
    expect(prompt.startsWith(ORIGINAL)).toBe(true);
    expect(prompt.indexOf("Pergunta do agente: Como ligar a troca?")).toBeGreaterThan(0);
    expect(prompt.indexOf("Resposta da pessoa: Opt-in por trabalho")).toBeGreaterThan(prompt.indexOf("Pergunta do agente"));
    expect(prompt.endsWith(CONTINUATION_INSTRUCTION)).toBe(true);
  });

  it("V-06b sends the last 60,000 characters with the notice, and nothing cut at exactly 60,000", () => {
    const text = "x".repeat(CONTINUATION_MAX_CHARS * 4);
    const long: ContinuationEntry[] = [{ speaker: "agent", text: `INICIO${text}FIM` }];
    const tail = formatTranscript(long).slice(-CONTINUATION_MAX_CHARS);
    const prompt = buildContinuationPrompt({ originalPrompt: null, transcript: long });
    expect(prompt).toContain(`${CONTINUATION_OMITTED_NOTICE}\n${tail}`);
    expect(prompt).not.toContain("INICIO");
    const exactText = "y".repeat(CONTINUATION_MAX_CHARS - "Agente: ".length);
    const exact = buildContinuationPrompt({ originalPrompt: null, transcript: [{ speaker: "agent", text: exactText }] });
    expect(formatTranscript([{ speaker: "agent", text: exactText }]).length).toBe(CONTINUATION_MAX_CHARS);
    expect(exact).not.toContain(CONTINUATION_OMITTED_NOTICE);
    expect(exact).toContain(exactText);
  });

  it("V-06c puts the pending message at the end marked as unanswered, outside the cut", () => {
    const transcript: ContinuationEntry[] = [{ speaker: "agent", text: "z".repeat(CONTINUATION_MAX_CHARS * 2) }];
    const prompt = buildContinuationPrompt({ originalPrompt: ORIGINAL, transcript, pendingMessage: "agora rode os testes" });
    expect(prompt).toContain("Mensagem da pessoa ainda sem resposta:\nagora rode os testes");
    expect(prompt.indexOf("agora rode os testes")).toBeGreaterThan(prompt.indexOf(CONTINUATION_OMITTED_NOTICE));
  });

  it("V-06d sends only the original prompt and the instruction when there is no conversation", () => {
    const prompt = buildContinuationPrompt({ originalPrompt: ORIGINAL, transcript: [] });
    expect(prompt).toBe(`${ORIGINAL}\n\n${CONTINUATION_INSTRUCTION}`);
  });
});
