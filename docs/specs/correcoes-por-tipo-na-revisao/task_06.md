---
status: completed
title: Tela de Correções, lotes e títulos
type: frontend
complexity: medium
---

# Task 06: Tela de Correções, lotes e títulos

## Visão geral
Troca o campo "Execução" do início da revisão por "Correções" (Padrão + "Escolher por tipo") e mostra os lotes por rodada, o título com o lote da vez, as Correções no resumo e o rótulo da sessão por tipo.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `apps/web/AGENTS.md`, `apps/web/DESIGN.md`, `.claude/rules/code-standards.md`) e a skill `nextjs-folder-structure` antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001, REQ-002, REQ-003 / US-01 cen. 1 e 3 / NFR-03: formulário com "Revisão" e "Correções · Padrão"; disclosure "Escolher por tipo" com os 8 tipos da RN-01, cada um "Seguir o padrão" ou escolha própria; prefill por `defaults.fixes`; envio de `fixes`.
- REQ-017 / RN-07: `ReviewBatchList` por rodada com número, tipo, complexidade, achados (texto), escolha e estado (Na fila, Executando, Falhou, Concluído, Não executado).
- REQ-018: título "Rodada N · Corrigindo lote K de T (tipo) com <agente>"; Relatório inteiro: "Rodada N · Corrigindo o relatório inteiro com <agente>".
- REQ-020: resumo "Correções: Padrão …; backend …; refactor …".
- REQ-021: sessão rotulada "Correção da revisão · backend" / "Correção da revisão · padrão"; o terminal da etapa abre `executeSessionId` (sessão do lote da vez).
- RN-05 / RN-06: escolhas não editáveis com o ciclo em andamento; leitores só veem.
- NFR-02: tipo e achados renderizados como texto (sem `dangerouslySetInnerHTML`).

## Interfaces
- **Consome:** `ReviewGetView.defaults.fixes`, `ReviewCycleView.fixes`, `step.batch`, `rounds[].batches` (tasks 03 e 05); `tasks.review.start` com `fixes`.
- **Produz:** `components/FixChoicesField.tsx`, `components/ReviewBatchList.tsx` em `apps/web/src/features/issues/assigned-work/`.

## Mini-tarefas

- [x] **06.1 — Campo Correções com "Escolher por tipo"**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/FixChoicesField.tsx` (criar), `FixChoicesField.test.tsx` (criar), `ReviewStartForm.tsx`, `ReviewStartForm.test.tsx` (alterar), `hooks/useReviewStartFlow.ts`, `reviewContract.ts`, `reviewCopy.ts` (alterar)
  - **Testes:** V-11a, V-11b, V-11c, V-11d, V-11e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/FixChoicesField.test.tsx src/features/issues/assigned-work/components/ReviewStartForm.test.tsx` passa
- [x] **06.2 — Lotes por rodada e Correções no resumo**
  - **Arquivos:** `components/ReviewBatchList.tsx` (criar), `ReviewBatchList.test.tsx` (criar), `ReviewRoundList.tsx`, `ReviewCycleStatus.tsx` (alterar), `ReviewStageContent.test.tsx` (alterar)
  - **Testes:** V-12d, V-12e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ReviewBatchList.test.tsx src/features/issues/assigned-work/components/ReviewStageContent.test.tsx` passa
- [x] **06.3 — Títulos e rótulo da sessão por tipo**
  - **Arquivos:** `reviewModel.ts`, `reviewModel.test.ts`, `progressHeadlines.ts`, `sessionDialogCopy.ts` (alterar), `components/ReviewSessionButton.tsx` (alterar se ele monta o rótulo), `components/ReviewStage.test.tsx` (alterar)
  - **Testes:** V-12f, V-12g, V-12h
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/reviewModel.test.ts src/features/issues/assigned-work/components/ReviewStage.test.tsx` passa; `pnpm --dir apps/web test` inteiro (uma vez), `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Reaproveite o seletor de agente/modelo/esforço que o "Execução" usa hoje em `ReviewStartForm.tsx`. "Escolher por tipo" é um botão com `aria-expanded` e `aria-controls`, fechado por padrão; cada linha tem o nome do tipo como rótulo. Copy em pt-BR, no `reviewCopy.ts` da web.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.tsx`, `ReviewRoundList.tsx`, `ReviewCycleStatus.tsx`, `ReviewSessionButton.tsx`
- `apps/web/src/features/issues/assigned-work/reviewModel.ts`, `progressHeadlines.ts`, `sessionDialogCopy.ts`

### Arquivos afetados
- Listados nas mini-tarefas.

### Decisões relacionadas
- DEC-06: a web envia só `fixes`.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-11a: sem ciclos anteriores → "Revisão" e "Correções · Padrão" com Claude Code · Opus · Máximo; não existe campo "Execução"; "Escolher por tipo" fechado com `aria-expanded="false"`
- [x] V-11b: abrir e fechar "Escolher por tipo" por Enter/Espaço → `aria-expanded` alterna, foco permanece no botão; aberto lista frontend, backend, docs, test, infra, refactor, chore, bugfix nessa ordem, cada um rotulado pelo nome e com "Seguir o padrão"
- [x] V-11c: `defaults.fixes` com Padrão Codex · gpt-5 · Alto e `refactor` Claude Code · Sonnet · Baixo → Padrão preenchido com Codex, `refactor` com a escolha própria, os outros seis em "Seguir o padrão"
- [x] V-11d: backend = Claude Code · Opus · Máximo e refactor = Claude Code · Sonnet · Baixo, iniciar → pedido com `fixes = { default, byType: [backend, refactor] }` e sem `executor`
- [x] V-11e: start recusado com `fieldErrors.type = "test"` → mensagem de indisponibilidade visível na linha "test"
- [x] V-12d: rodada com lotes nos 5 estados → textos "Na fila", "Executando", "Falhou", "Concluído", "Não executado", cada lote com número, tipo, complexidade, achados e "Claude Code · Opus · Máximo"; achados com `<b>x</b>` aparecem como texto literal
- [x] V-12e: resumo do ciclo com Padrão + backend + refactor → "Correções: Padrão Claude Code · Opus · Máximo; backend Claude Code · Opus · Máximo; refactor Claude Code · Sonnet · Baixo"
- [x] V-12f: `step.batch = { position: 2, total: 3, label: "backend", agent: "claude" }` na rodada 1 → título "Rodada 1 · Corrigindo lote 2 de 3 (backend) com Claude Code"
- [x] V-12g: Relatório inteiro → "Rodada 1 · Corrigindo o relatório inteiro com Claude Code"
- [x] V-12h: sessão do lote backend → rótulo "Correção da revisão · backend"; Relatório inteiro → "Correção da revisão · padrão"; o botão do terminal abre `executeSessionId`

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; `pnpm --dir apps/web test` verde.
- Typecheck e lint da web sem erros.

## Registro de execução

- 2026-11-28 · 06.1: `FixChoicesField.tsx` (Padrão + disclosure "Escolher por tipo" com `aria-expanded`/`aria-controls`, uma linha por tipo da RN-01 com "Seguir o padrão" ou escolha própria; abre sozinho quando a recusa aponta um tipo), `ReviewStartForm.tsx` envia `fixes` (sem `executor`), `useReviewStartFlow.ts` guarda `{ message, type }`, `reviewContract.ts` (`FixChoices`, `FixType`, `FIX_TYPES`, tipos de lote), `reviewCopy.ts` (sai "Execução", entram "Correções", "Padrão", "Escolher por tipo", "Seguir o padrão"). Fora da lista, para V-11e: `reviewFailure.ts` (`reviewFailureType` lê `fieldErrors.type`) e `hooks/useReviewActions.ts` (outcome `failed` leva o `type`). `vitest run FixChoicesField.test.tsx ReviewStartForm.test.tsx` → 12 passed.
- 2026-11-28 · 06.2: `ReviewBatchList.tsx` (lista "Lotes da rodada N" com nome do lote ou "Relatório inteiro", complexidade, estado RN-07, achados e escolha, tudo como texto), `ReviewRoundList.tsx` a coloca em cada rodada, `ReviewCycleStatus.tsx` mostra "Correções: Padrão …; tipo …" via `fixesSummary` em `reviewCopy.ts`. `vitest run ReviewBatchList.test.tsx ReviewStageContent.test.tsx` → 9 passed (V-11c antigo trocou "Execução:" por "Correções:").
- 2026-11-28 · 06.3: `reviewModel.ts` usa `step.batch` no título ("Rodada N · Corrigindo lote K de T (tipo) com <agente>", K = `position`, a ordem de execução, como no V-12f; "Corrigindo o relatório inteiro" quando `number = null`; sem lote, o título antigo "Executando com" do caminho legado). Textos em `reviewCopy.ts`. `sessionDialogCopy.ts` rotula a sessão `review_execute` como "Correção da revisão · <tipo>" ("· padrão" para o label `(padrão)`). `ReviewSessionButton.tsx` não mudou: já abre `step.sessionId`, que no papel execute é o `executeSessionId` do lote da vez. `progressHeadlines.ts` não mudou: a lista Em andamento já recebe o agente do lote em `review.executor` (task 05).
- Fora dos arquivos listados (motivo: a sessão não sabia o próprio tipo, e o rótulo da REQ-021 aparece no dialog de sessões, que fica acima da etapa e não lê a view do ciclo): `ExecutionSessionRow.fixLabel` em `packages/api/src/application/database/dao/terminalExecutionDao.ts`, a leitura em `drizzleTerminalExecutionDao.ts` + `terminalFixLabelQuery.ts` (novo; label do lote ou do label que usou a sessão, só para `review_execute`), o campo no `terminalExecutionReader.ts`, a fixture `apps/web/src/test/execution.ts` (`fixLabel: null`) e o teste V-12h de leitura em `packages/api/test/review-fix-batches-read.test.ts`.
- Pronto quando: `vitest run reviewModel.test.ts ReviewStage.test.tsx` → 35 passed; `pnpm --dir apps/web test` → 146 arquivos, 802 passed; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros. Como a API mudou: `pnpm --dir packages/api typecheck` ok, `test` → 1098 passed, `test:integration` → 1175 passed, 5 skipped e as mesmas 2 falhas de collation registradas na task 05 (V-10e, V-04a; passam com `LANG=C`).
- 2026-11-29 · Review-001, lote 4 (M-1): movidos os testes de `ReviewConfirm` sem mudar nomes ou oráculos para `ReviewConfirm.test.tsx`; `ReviewStartForm.test.tsx` ficou com 100 linhas. Testes web afetados → 10 passed; `pnpm --dir apps/web typecheck` e `pnpm lint` passaram.
- 2026-11-29 · Review-002, lote 3 (M-4): registrado o lote anterior, arquivos e verificações acima; nenhuma alteração de código nesta rodada para esta tarefa. `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/correcoes-por-tipo-na-revisao` executado após os registros.
