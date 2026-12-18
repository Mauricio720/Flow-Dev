import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CHECKS_QUESTION, VISIBILITY_QUESTION, questionOf } from "@/test/session";
import { QuestionRequestCard } from "./QuestionRequestCard";

const SUBMIT = { name: "Enviar respostas" };

function show(entry = questionOf(), onAnswer = vi.fn().mockResolvedValue(null), canAnswer = true) {
  render(<QuestionRequestCard entry={entry} canAnswer={canAnswer} busy={false} onAnswer={onAnswer} />);
  return onAnswer;
}

describe("QuestionRequestCard", () => {
  it("submits stable IDs for questions whose labels are identical", async () => {
    const first = { ...VISIBILITY_QUESTION, id: "codex-q1", question: "Confirmar?", options: [{ label: "Sim", description: "" }] };
    const second = { ...first, id: "codex-q2" };
    const onAnswer = show(questionOf({ questions: [first, second] }));
    await userEvent.click(within(screen.getByRole("group", { name: "Confirmar?" })).getByRole("radio", { name: "Sim" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Confirmar?" })).getByRole("radio", { name: "Sim" }));
    await userEvent.click(screen.getByRole("button", SUBMIT));
    expect(onAnswer).toHaveBeenCalledWith("q1", { "codex-q1": { labels: ["Sim"] }, "codex-q2": { labels: ["Sim"] } });
  });

  it("V-28a shows the question as a labelled group of options with descriptions and Outra, and sends the free text", async () => {
    const onAnswer = show();
    const group = screen.getByRole("group", { name: "Quem pode ver os comentários?" });
    expect(within(group).getAllByRole("radio")).toHaveLength(3);
    expect(within(group).getByRole("radio", { name: /Só membros \(Recomendado\)/ })).toBeTruthy();
    expect(within(group).getByText("Apenas quem é do projeto")).toBeTruthy();
    expect(within(group).getByText("Também visitantes")).toBeTruthy();
    await userEvent.click(within(group).getByRole("radio", { name: "Outra" }));
    await userEvent.type(within(group).getByLabelText("Sua resposta"), "Só o autor e os administradores");
    await userEvent.click(screen.getByRole("button", SUBMIT));
    expect(onAnswer).toHaveBeenCalledWith("q1", { [VISIBILITY_QUESTION.question]: { labels: [], other: "Só o autor e os administradores" } });
  });

  it("REQ-063 shows the short title and says whether one option or several can be chosen", () => {
    show(questionOf({ questions: [VISIBILITY_QUESTION, CHECKS_QUESTION] }));
    expect(screen.getByText("Visibilidade · Escolha uma opção")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Verificações/ }));
    expect(screen.getByText("Verificações · Escolha uma ou mais opções")).toBeTruthy();
  });

  it("V-28a sends the chosen option label alone", async () => {
    const onAnswer = show();
    await userEvent.click(screen.getByRole("radio", { name: /Qualquer pessoa/ }));
    await userEvent.click(screen.getByRole("button", SUBMIT));
    expect(onAnswer).toHaveBeenCalledWith("q1", { [VISIBILITY_QUESTION.question]: { labels: ["Qualquer pessoa"] } });
  });

  it("V-51d sends a secret answer without rendering it, uses a password field, clears local state, and redacts history", async () => {
    const question = { ...VISIBILITY_QUESTION, id: "secret-q", secret: true, allowOther: true };
    const onAnswer = show(questionOf({ questions: [question] }));
    await userEvent.click(screen.getByRole("radio", { name: "Outra" }));
    const field = screen.getByLabelText("Sua resposta") as HTMLInputElement;
    await userEvent.type(field, "senha temporária");
    expect(field.type).toBe("password");
    expect(document.body.textContent).not.toContain("senha temporária");
    await userEvent.click(screen.getByRole("button", SUBMIT));
    expect(onAnswer).toHaveBeenCalledWith("q1", { "secret-q": { labels: [], other: "senha temporária" } });
    expect(screen.queryByLabelText("Sua resposta")).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: "Outra" }));
    expect((screen.getByLabelText("Sua resposta") as HTMLInputElement).value).toBe("");
    render(<QuestionRequestCard entry={questionOf({ status: "answered", questions: [question], answers: { "secret-q": "senha temporária" } })} canAnswer busy={false} onAnswer={onAnswer} />);
    expect(screen.getByText("(resposta oculta)")).toBeTruthy();
    expect(document.body.textContent).not.toContain("senha temporária");
  });

  it("V-51i hides prohibited Outra and supports an open-ended question when the Codex permits it", async () => {
    const restricted = { ...VISIBILITY_QUESTION, options: [], allowOther: false };
    const view = render(<QuestionRequestCard entry={questionOf({ questions: [restricted] })} canAnswer busy={false} onAnswer={vi.fn()} />);
    expect(screen.queryByRole("radio", { name: "Outra" })).toBeNull();
    expect((screen.getByRole("button", SUBMIT) as HTMLButtonElement).disabled).toBe(true);
    view.unmount();
    const openEnded = { ...VISIBILITY_QUESTION, options: [], allowOther: true };
    render(<QuestionRequestCard entry={questionOf({ questions: [openEnded] })} canAnswer busy={false} onAnswer={vi.fn()} />);
    await userEvent.click(screen.getByRole("radio", { name: "Outra" }));
    expect(screen.getByLabelText("Sua resposta")).toBeTruthy();
    expect((screen.getByRole("button", SUBMIT) as HTMLButtonElement).disabled).toBe(true);
  });

  it("V-28b keeps the submit disabled until every question is answered, then sends both answers", async () => {
    const onAnswer = show(questionOf({ questions: [VISIBILITY_QUESTION, CHECKS_QUESTION] }));
    const submit = () => screen.getByRole("button", SUBMIT) as HTMLButtonElement;
    await userEvent.click(screen.getByRole("radio", { name: /Só membros/ }));
    expect(submit().disabled).toBe(true);
    await userEvent.click(screen.getByRole("checkbox", { name: /lint/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /test/ }));
    expect(submit().disabled).toBe(false);
    await userEvent.click(submit());
    expect(onAnswer).toHaveBeenCalledWith("q1", { [VISIBILITY_QUESTION.question]: { labels: ["Só membros (Recomendado)"] }, [CHECKS_QUESTION.question]: { labels: ["lint", "test"] } });
  });

  it("V-28b lets the person untick a box and keeps the submit disabled for an empty Outra or one over 2000 characters", async () => {
    show(questionOf({ questions: [CHECKS_QUESTION] }));
    const submit = () => screen.getByRole("button", SUBMIT) as HTMLButtonElement;
    await userEvent.click(screen.getByRole("checkbox", { name: /lint/ }));
    expect(submit().disabled).toBe(false);
    await userEvent.click(screen.getByRole("checkbox", { name: /lint/ }));
    expect(submit().disabled).toBe(true);
    await userEvent.click(screen.getByRole("checkbox", { name: "Outra" }));
    expect(submit().disabled).toBe(true);
    await userEvent.click(screen.getByLabelText("Sua resposta"));
    await userEvent.paste("x".repeat(2_001));
    expect(submit().disabled).toBe(true);
    expect(screen.getByText("A resposta pode ter até 2.000 caracteres.")).toBeTruthy();
  });

  it("V-28b shows the server refusal when the request was already answered", async () => {
    show(questionOf(), vi.fn().mockResolvedValue("Este pedido já foi respondido."));
    await userEvent.click(screen.getByRole("radio", { name: /Qualquer pessoa/ }));
    await userEvent.click(screen.getByRole("button", SUBMIT));
    expect((await screen.findByRole("alert")).textContent).toBe("Este pedido já foi respondido.");
  });

  it("V-28c shows an option preview as escaped Markdown in a monospace block", () => {
    const withPreview = { ...VISIBILITY_QUESTION, options: [{ label: "A | B", description: "Tabela", preview: "```\nA | B\n```\n<script>x</script>" }, VISIBILITY_QUESTION.options[1]!] };
    show(questionOf({ questions: [withPreview] }));
    const block = screen.getByText("A | B", { selector: "code" });
    expect(block.closest("span.font-mono")).not.toBeNull();
    expect(document.querySelector("script")).toBeNull();
    expect(screen.getByText(/<script>x<\/script>/)).toBeTruthy();
  });

  it("shows an answered request with the answers and no controls, and a cancelled one as Cancelada", () => {
    show(questionOf({ status: "answered", answers: { [VISIBILITY_QUESTION.question]: "Qualquer pessoa" } }));
    expect(screen.getByText("Qualquer pessoa")).toBeTruthy();
    expect(screen.getByText("Respondida")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a cancelled request as Cancelada and a pending one to a reader as waiting for the operator", () => {
    const { rerender } = render(<QuestionRequestCard entry={questionOf({ status: "cancelled" })} canAnswer busy={false} onAnswer={vi.fn()} />);
    expect(screen.getByText("Cancelada")).toBeTruthy();
    rerender(<QuestionRequestCard entry={questionOf()} canAnswer={false} busy={false} onAnswer={vi.fn()} />);
    expect(screen.getByText("Aguardando a pessoa operadora")).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  describe("tabs, one per question", () => {
    const CONFIRM_QUESTION = { ...VISIBILITY_QUESTION, question: "Pode publicar?", header: "", options: [{ label: "Sim", description: "" }, { label: "Não", description: "" }] };
    const THREE = [VISIBILITY_QUESTION, CHECKS_QUESTION, CONFIRM_QUESTION];
    const tab = (name: RegExp) => screen.getByRole("tab", { name });

    it("CA-01 shows one tab per question, only the selected panel, and titles a question without header by its number", () => {
      show(questionOf({ questions: THREE }));
      expect(screen.getAllByRole("tab")).toHaveLength(3);
      expect(tab(/Pergunta 3/)).toBeTruthy();
      expect(tab(/Visibilidade/).getAttribute("aria-selected")).toBe("true");
      expect(screen.getByRole("tabpanel").textContent).toContain(VISIBILITY_QUESTION.question);
      expect(screen.queryByRole("group", { name: CHECKS_QUESTION.question })).toBeNull();
    });

    it("CA-01 shows a single question without a tab bar", () => {
      show();
      expect(screen.queryByRole("tablist")).toBeNull();
      expect(screen.getByRole("group", { name: VISIBILITY_QUESTION.question })).toBeTruthy();
    });

    it("CA-02 CA-03 marks a tab as answered and a single choice jumps to the next question without an answer", async () => {
      show(questionOf({ questions: THREE }));
      expect(tab(/Visibilidade, sem resposta/)).toBeTruthy();
      await userEvent.click(screen.getByRole("radio", { name: /Qualquer pessoa/ }));
      expect(tab(/Visibilidade, respondida/)).toBeTruthy();
      expect(tab(/Verificações/).getAttribute("aria-selected")).toBe("true");
      await userEvent.click(screen.getByRole("checkbox", { name: /lint/ }));
      expect(tab(/Verificações, respondida/).getAttribute("aria-selected")).toBe("true");
      await userEvent.click(tab(/Pergunta 3/));
      await userEvent.click(screen.getByRole("radio", { name: "Outra" }));
      expect(tab(/Pergunta 3/).getAttribute("aria-selected")).toBe("true");
    });

    it("CA-03 skips answered questions when advancing and wraps to an earlier one still open", async () => {
      show(questionOf({ questions: THREE }));
      await userEvent.click(tab(/Pergunta 3/));
      await userEvent.click(screen.getByRole("radio", { name: "Sim" }));
      expect(tab(/Visibilidade/).getAttribute("aria-selected")).toBe("true");
    });

    it("CA-03 moves between tabs with the arrow keys and keeps what was filled", async () => {
      show(questionOf({ questions: THREE }));
      await userEvent.click(tab(/Visibilidade/));
      await userEvent.click(screen.getByRole("radio", { name: /Qualquer pessoa/ }));
      tab(/Verificações/).focus();
      await userEvent.keyboard("{ArrowLeft}");
      expect(document.activeElement).toBe(tab(/Visibilidade/));
      expect((screen.getByRole("radio", { name: /Qualquer pessoa/ }) as HTMLInputElement).checked).toBe(true);
      await userEvent.keyboard("{ArrowLeft}");
      expect(tab(/Pergunta 3/).getAttribute("aria-selected")).toBe("true");
    });

    it("CA-04 enables the submit outside the tabs only when every question is answered and keeps the answers after a refusal", async () => {
      const onAnswer = show(questionOf({ questions: [VISIBILITY_QUESTION, CONFIRM_QUESTION] }), vi.fn().mockResolvedValue("Falhou."));
      const submit = () => screen.getByRole("button", SUBMIT) as HTMLButtonElement;
      expect(screen.getByRole("tabpanel").contains(submit())).toBe(false);
      await userEvent.click(screen.getByRole("radio", { name: /Só membros/ }));
      expect(submit().disabled).toBe(true);
      await userEvent.click(screen.getByRole("radio", { name: "Não" }));
      await userEvent.click(submit());
      expect(onAnswer).toHaveBeenCalledWith("q1", { [VISIBILITY_QUESTION.question]: { labels: ["Só membros (Recomendado)"] }, [CONFIRM_QUESTION.question]: { labels: ["Não"] } });
      expect((await screen.findByRole("alert")).textContent).toBe("Falhou.");
      expect(tab(/Pergunta 2, respondida/)).toBeTruthy();
      expect(submit().disabled).toBe(false);
    });

    it("CA-05 shows each question with its answer in tabs, hides a secret and states the request once", async () => {
      const secret = { ...CONFIRM_QUESTION, id: "secret", secret: true };
      show(questionOf({ status: "answered", questions: [VISIBILITY_QUESTION, secret], answers: { [VISIBILITY_QUESTION.question]: "Qualquer pessoa", secret: "abc" } }));
      expect(screen.getByRole("tabpanel").textContent).toContain("Qualquer pessoa");
      await userEvent.click(tab(/Pergunta 2/));
      expect(screen.getByRole("tabpanel").textContent).toContain("(resposta oculta)");
      expect(document.body.textContent).not.toContain("abc");
      expect(screen.getAllByText("Respondida")).toHaveLength(1);
    });

    it("CA-05 shows cancelled and read-only requests in tabs without a form", () => {
      const { rerender } = render(<QuestionRequestCard entry={questionOf({ status: "cancelled", questions: THREE })} canAnswer busy={false} onAnswer={vi.fn()} />);
      expect(screen.getAllByRole("tab")).toHaveLength(3);
      expect(screen.getByText("Cancelada")).toBeTruthy();
      rerender(<QuestionRequestCard entry={questionOf({ questions: THREE })} canAnswer={false} busy={false} onAnswer={vi.fn()} />);
      expect(screen.getAllByRole("tab")).toHaveLength(3);
      expect(screen.queryByRole("radio")).toBeNull();
      expect(screen.queryByRole("button", SUBMIT)).toBeNull();
    });
  });
});
