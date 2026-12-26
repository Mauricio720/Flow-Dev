export const EXAMPLES_TITLE = "Exemplos de desenvolvimento";
export const EXAMPLES_INTRO = "Experiências geradas pelo motor sobre documentos do repositório.";
export const EXAMPLE_LABEL = "Exemplo de desenvolvimento";
export const BACK_TO_EXAMPLES = "Voltar aos exemplos";
export const HAS_PRODUCT_ENTRY = "Este tipo já tem entrada no produto";
export const NO_PRODUCT_ENTRY = "No produto, este tipo aparece na etapa do trabalho";
export const IDENTITY_LABEL = "Identificação do exemplo";
export const FIELD_LABEL = { document: "Documento", commit: "Commit", agent: "Agente", model: "Modelo", effort: "Esforço", date: "Data" };
export const PROFILE_LABEL: Record<string, string> = { instruction: "Instrução", skill: "Skill", rule: "Rule", spec: "Spec", task: "Tarefa", review: "Revisão", qa: "QA", generic: "Genérico" };

export const examplePath = (id: string) => `/dev/comprehension/${encodeURIComponent(id)}`;
export const EXAMPLES_PATH = "/dev/comprehension";
export const entryText = (hasProductEntry: boolean) => hasProductEntry ? HAS_PRODUCT_ENTRY : NO_PRODUCT_ENTRY;

export const SIMULATED_TITLE = "Estados simulados";
export const SIMULATED_INTRO = "Como a tela do produto avisa cada situação, a partir de um exemplo gravado.";
export const SIMULATED_LABEL = "Estado simulado";
export const SIMULATED_STATE_TITLE = { pending: "Imagem pendente", failed: "Imagem com erro", partial: "Leitura parcial", legacy: "Versão anterior" };
