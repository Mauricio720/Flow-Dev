import type { ComprehensionProfile } from "../comprehensionSource";
import { PENDING_STEP } from "../readingSteps";
export const taskProfile: ComprehensionProfile = {
  id: "task",
  roles: [{ id: "goal", label: "objetivo" }, { id: "steps", label: "mini-tarefas" }, { id: "dependencies", label: "dependências" }, { id: "change", label: "o que muda no produto e no código" }, { id: "pending", label: "o que ainda depende de decisão da pessoa" }, { id: "evidence", label: "verificação" }],
  reading: "Extraia objetivo, dependências, mini-tarefas, o que muda no produto, arquivos e comandos de verificação. Em `pending` entram só premissas, bloqueios e perguntas que a pessoa ainda precisa resolver.",
  teaching: "A pessoa lê para saber o que será feito, em que ordem e como se confere.",
  questions: ["O que esta tarefa entrega?", "O que libera cada passo?", "Que comando prova que terminou?"], reportsState: true,
  steps: [
    { id: "goal", label: "Objetivo", roles: ["goal"], empty: "O documento não diz o objetivo.", guide: "Diga o que fica pronto e por que isso importa." },
    { id: "steps", label: "Passos", roles: ["steps", "dependencies"], empty: "O documento não lista passos.", guide: "Mostre a sequência e o que libera cada passo; o módulo principal é a jornada das tarefas ou mini-tarefas." },
    { id: "change", label: "O que muda", roles: ["change"], empty: "O documento não diz o que muda.", guide: "Diga o que muda no produto e que partes do código mudam." },
    PENDING_STEP,
    { id: "proof", label: "Como se prova", roles: ["evidence"], empty: "O documento não diz como conferir.", guide: "Conecte o que fica pronto ao teste ou comando que prova." },
  ],
};
