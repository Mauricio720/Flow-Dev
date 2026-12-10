---
status: completed
title: Leitores de relatório e de bug e regras do prompt
type: backend
complexity: medium
---

# Task 01: Leitores de relatório e de bug e regras do prompt

## Visão geral
Entrega as funções puras do servidor que todo o resto consome: IDs de bug citados num Markdown, as seções "Resumo" e "O que depende de você" de um relatório e a estrutura de um documento de bug. Também acrescenta ao pedido de teste/reteste do QA as regras de formato (REQ-019, REQ-020). Skill: `layered-backend` (funções puras em `services/review/`, DEC-04).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar; aplique as skills obrigatórias indicadas abaixo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- Regra "Bug citado" (spec §7): `BUG-` + 8 dígitos + `-` + slug minúsculo com hífens; cada ID uma vez (B-01).
- REQ-002/REQ-003 (lado servidor): extrair o texto de "Resumo" e "O que depende de você", reconhecidos pelo texto do título normalizado (qualquer nível, sem diferença de maiúsculas e acentos, B-04); seção ausente → `null`.
- REQ-009/REQ-014 (lado servidor), B-02, B-03: ler título (`# …`), impacto, situação, persona, passo da jornada, resumo, passos, esperado, obtido e imagens (sintaxe `![alt](caminho)` da seção de evidências) do modelo de bug da skill `qa-report`; campo ausente → `null`.
- REQ-019: o pedido de teste e de reteste DEVE exigir "## Resumo" (2 a 5 frases em português simples) e "## O que depende de você" (ou "Nada.") logo depois do título do relatório.
- REQ-020: o mesmo pedido DEVE exigir os rótulos do modelo de bug e cada captura como imagem Markdown, com caminho relativo ao documento do bug.

## Interfaces
- **Consome:** `packages/api/src/application/services/review/cycleProfiles/qaPrompts.ts` (`reportRules`); modelo de bug em `docs/qa/bugs/` (exemplo real) e na skill `qa-report` (`bug-registry.md`).
- **Produz:**
  - `citedBugIds(markdown: string): string[]` em `packages/api/src/application/services/review/qaBugCitations.ts` (ordem da primeira aparição, sem repetição).
  - `reportSummary(markdown: string): { overview: string | null; operatorActions: string | null }` em `packages/api/src/application/services/review/qaReportSummary.ts`.
  - `parseBugDocument(markdown: string): QaBugDocument` em `packages/api/src/application/services/review/qaBugDocument.ts`, com `type QaBugDocument = { title: string | null; impact: string | null; status: string | null; persona: string | null; journeyStep: string | null; details: { summary: string | null; reproduction: string | null; expected: string | null; actual: string | null }; images: { alt: string; path: string }[] }`.

## Mini-tarefas

- [x] **01.1 — IDs citados e seções do resumo**
  - **Arquivos:** `packages/api/src/application/services/review/qaBugCitations.ts` (criar), `packages/api/src/application/services/review/qaBugCitations.test.ts` (criar), `packages/api/src/application/services/review/qaReportSummary.ts` (criar), `packages/api/src/application/services/review/qaReportSummary.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-02a, V-02b, V-02c, V-02d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/review/qaBugCitations.test.ts packages/api/src/application/services/review/qaReportSummary.test.ts` passa
- [x] **01.2 — Leitor do documento de bug**
  - **Arquivos:** `packages/api/src/application/services/review/qaBugDocument.ts` (criar; se passar de 100 linhas, separar a leitura de seções em `qaMarkdownSections.ts`), `packages/api/src/application/services/review/qaBugDocument.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/review/qaBugDocument.test.ts` passa
  - **Nota:** o caso V-03d usa como fixture uma cópia de um documento real de `docs/qa/bugs/` (sem imagens, só evidências em texto → `images: []`).
- [x] **01.3 — Regras do pedido de teste e reteste**
  - **Arquivos:** `packages/api/src/application/services/review/cycleProfiles/qaPrompts.ts` (alterar), `packages/api/src/application/services/review/cycleProfiles/qaPrompts.test.ts` (alterar)
  - **Testes:** V-04a, V-04b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/review/cycleProfiles/qaPrompts.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Espelhe `packages/api/src/application/services/review/qaImageRefs.ts` (função pura sobre Markdown com teste ao lado). A normalização de título remove `#`, acentos (NFD) e maiúsculas antes de comparar. A seção termina no próximo título de nível igual ou menor. Rótulos do bug (Impact, Status, Persona, Journey step etc.) vêm do modelo da skill `qa-report`; confirme no exemplo real.

### Arquivos relevantes
- `packages/api/src/application/services/review/qaImageRefs.ts`: extração de imagens existente, reaproveitável para `images`.
- `docs/qa/reports/2026-11-30-notificacoes-por-email-rodada-1.md`: relatório real com IDs na matriz e nos relatos.

### Decisões relacionadas
- DEC-01, DEC-02, DEC-04 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-01a: relatório com IDs na matriz e nos relatos → todos os IDs válidos, na ordem da primeira aparição · função pura
- [x] V-01b: o mesmo ID citado 3 vezes → aparece uma vez (B-01) · função pura
- [x] V-01c: `BUG-001`, `BUG-20261130-Rodape` e `BUG-2026113-x` → ignorados · função pura
- [x] V-02a: relatório com "## Resumo" e "## O que depende de você" seguidas de "## Scope" → os dois textos, sem o conteúdo de "Scope" · função pura
- [x] V-02b: só "## Resumo" → `operatorActions: null` (REQ-003) · função pura
- [x] V-02c: relatório antigo sem as seções → ambos `null` · função pura
- [x] V-02d: "### resumo" e "## O que depende de voce" → reconhecidas (B-04) · função pura
- [x] V-03a: documento no modelo completo com 2 imagens → todos os campos e 2 imagens com alt e caminho · função pura
- [x] V-03b: documento sem linha "# …" → `title: null` (B-02) · função pura
- [x] V-03c: documento sem impacto e sem situação → ambos `null`, demais campos lidos (B-03) · função pura
- [x] V-03d: exemplo real de `docs/qa/bugs/` → título, impacto, situação e passos corretos; seção de evidências não vaza para "Obtido" · função pura
- [x] V-04a: pedido de teste → contém "## Resumo", "## O que depende de você", a regra de imagem Markdown relativa ao documento do bug e o caminho do relatório da rodada · função pura
- [x] V-04b: pedido de reteste → contém as mesmas regras e o caminho do relatório do reteste · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Typecheck e lint de `packages/api` sem erros; arquivos ≤ 100 linhas, funções ≤ 30 linhas, sem comentários.

## Registro de execução

- 2026-12-09 — Início da implementação. Skill `layered-backend` e `software-testing` lidas; spec e regras globais conferidas.
- 2026-12-09 — 01.1 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/qaBugCitations.test.ts src/application/services/review/qaReportSummary.test.ts`: 2 arquivos, 7 testes aprovados. O caminho descrito em “Pronto quando” incluía `packages/api/` apesar de `--dir packages/api`; executado o caminho relativo ao pacote.
- 2026-12-09 — 01.2 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/qaBugDocument.test.ts`: 1 arquivo, 4 testes aprovados; parser com 74 linhas.
- 2026-12-09 — 01.3 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts`: 1 arquivo, 9 testes aprovados; `pnpm --dir packages/api typecheck`: sem erros. Lint e suítes completas ficam para o gate único previsto em `_tasks.md`, após as tarefas solicitadas.
