---
status: completed
title: Resumo da rodada e relatório recolhido
type: frontend
complexity: medium
---

# Task 04: Resumo da rodada e relatório recolhido

## Visão geral
Na sub-aba Rodadas, cada rodada abre com o veredito, as contagens de bugs e as duas seções do resumo; o relatório completo fica num bloco recolhido "Ver relatório completo". Cria também os rótulos em português de impacto e situação, usados pela task_05. Skill: `nextjs-folder-structure`.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar; aplique as skills obrigatórias indicadas abaixo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-001: veredito, "N bugs nesta rodada · M abertos" e contagem por impacto (só impactos com ≥ 1), antes de qualquer outro conteúdo.
- REQ-002/REQ-003: seções "Resumo" e "O que depende de você" com esses títulos; ausente → omitida, sem erro.
- REQ-004: sem bug citado → "Nenhum bug nesta rodada.".
- REQ-005: relatório em `<details>` recolhido por padrão, rótulo "Ver relatório completo", conteúdo e imagens como hoje, caminho como detalhe discreto; o caminho deixa de ser título.
- REQ-006: relatório indisponível → veredito + mensagem atual, sem contagens nem bloco recolhido.
- Regra "Rótulos em português" (§7).
- NFR-01 (bloco recolhido abre pelo teclado e informa estado), NFR-03 (seções pelo Markdown seguro, sem imagens).
- Não muda (§9): sub-aba padrão, lista de rodadas, Plano de QA, rodadas da Revisão.

## Interfaces
- **Consome:** `QaContent.summary` e `QaContent.bugs` (task_03) via `apps/web/src/features/issues/assigned-work/qaContract.ts`.
- **Produz:** `apps/web/src/features/issues/assigned-work/qaBugModel.ts` com `impactLabel(value: string | null): string | null`, `statusLabel(value: string | null): string | null`, `isOpenStatus(value: string | null): boolean` e `impactCounts(bugs: QaBugBrief[]): { label: string; count: number }[]`; textos novos em `apps/web/src/features/issues/assigned-work/qaCopy.ts`.

## Mini-tarefas

- [x] **04.1 — Contrato e rótulos**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaContract.ts` (alterar), `apps/web/src/features/issues/assigned-work/qaBugModel.ts` (criar), `apps/web/src/features/issues/assigned-work/qaBugModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/qaCopy.ts` (alterar)
  - **Testes:** V-09e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaBugModel.test.ts` passa
- [x] **04.2 — `QaRoundSummary` + `QaFullReport` no lugar de `QaReport`**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/QaReport.tsx` (alterar: compõe os dois), `apps/web/src/features/issues/assigned-work/components/QaRoundSummary.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaFullReport.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaRoundSummary.test.tsx` (criar)
  - **Testes:** V-09a, V-09b, V-09c, V-09d, V-12a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaRoundSummary.test.tsx src/features/issues/assigned-work/components/QaSubTabs.test.tsx src/features/issues/assigned-work/components/QaDocuments.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
O bloco recolhido usa `<details>/<summary>` nativo (estado aberto/fechado acessível). As seções renderizam com `QaMarkdownView`/`qaMarkdown.ts` sem imagens. Testes de componente recebem dados prontos do contrato, como `QaDocuments.test.tsx`.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/QaReport.tsx`, `QaMarkdownView.tsx`, `QaRoundList.tsx`, `QaDocuments.test.tsx`.

### Decisões relacionadas
- DEC-02 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-09a: rodada reprovada com as duas seções e 2 bugs abertos (Impede concluir, Atrito) → "Reprovada", "2 bugs nesta rodada · 2 abertos", "Impede concluir 1 · Atrito 1", textos das seções e "Ver relatório completo" recolhido; o caminho não é título · componente
- [x] V-09b: acionar "Ver relatório completo" → relatório com imagens visível e caminho como detalhe · componente
- [x] V-09c: rodada antiga sem seções e sem bugs → veredito e "Nenhum bug nesta rodada.", sem títulos "Resumo"/"O que depende de você", sem erro · componente
- [x] V-09d: relatório `too_large` → veredito e a mensagem atual de relatório grande demais, sem contagens e sem bloco recolhido · componente
- [x] V-09e: rótulos → "Blocks-Completion" = "Impede concluir", " open " = "Aberto", "Urgent" fica "Urgent"; `impactCounts` omite impactos sem bug · função pura
- [x] V-12a: testes atuais de `QaSubTabs.test.tsx` e `QaDocuments.test.tsx` passam sem mudar as asserções do plano e da sub-aba padrão · componente

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Typecheck e lint de `apps/web` sem erros; arquivos ≤ 100 linhas.

## Registro de execução

### 2026-12-09
- 04.1: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaBugModel.test.ts` → 4 testes passaram.
- 04.2: `pnpm --dir apps/web exec vitest run .../QaRoundSummary.test.tsx .../QaSubTabs.test.tsx .../QaDocuments.test.tsx` → 18 testes passaram; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros.
- `QaDocuments.test.tsx` V-10h: a asserção do relatório aberto deixou de procurar o caminho como título (REQ-005) e passou a procurar o texto do caminho. As asserções do plano e da sub-aba padrão não mudaram.
- Contagem no singular quando há um só item ("1 bug nesta rodada · 1 aberto").
