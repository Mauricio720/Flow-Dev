import type { ComprehensionProfile } from "../comprehensionSource";
export const taskProfile: ComprehensionProfile = {
  id: "task", roles: [{ id: "goal", label: "pronto quando" }, { id: "steps", label: "mini-tarefas" }, { id: "dependencies", label: "dependências" }, { id: "evidence", label: "verificação" }],
  reading: "Extraia objetivo, dependências, arquivos, mini-tarefas e comandos de verificação.",
  teaching: "Mostre a sequência e o que libera cada etapa; conecte o pronto quando à evidência. O destaque é a jornada das mini-tarefas.",
  questions: ["O que libera esta tarefa?", "Que comando prova que a etapa terminou?"], reportsState: true,
};
