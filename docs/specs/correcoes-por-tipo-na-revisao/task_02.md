---
status: completed
title: Regras puras de lotes, escolhas, instruções e etapa
type: backend
complexity: medium
---

# Task 02: Regras puras de lotes, escolhas, instruções e etapa

## Visão geral
Implementa as regras sem banco que o resto da feature usa: o leitor da tabela de lotes (RN-04), a resolução de escolhas e padrões (RN-01 a RN-03), as instruções por lote e a leitura de `lote: N` no documento de etapa (DEC-04). Pode rodar em paralelo com a task 01.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- RN-04, REQ-007 (leitura), REQ-008 (ordem), REQ-015 (ilegível), B-02, B-03, B-04, NFR-02: parser estrito; qualquer desvio → `{ readable: false, reason }`.
- RN-01, RN-02, RN-03: lista de tipos, resolução da escolha do lote, padrões do formulário.
- REQ-012, REQ-015 (instrução de hoje), REQ-024 (instrução de ressalvas): instruções por lote só com número do lote e caminho do relatório (NFR-02).
- REQ-022 (motivo): `stageNotUpdatedReason` com lote e tipo: "A sessão de correção do lote 2 (backend) terminou sem atualizar docs/specs/x/reviews/etapa.md."
- DEC-04, B-09: leitor de etapa confere `lote` contra o lote da vez.

## Interfaces
- **Consome:** `reviewPrompts.ts`, `reviewRetryPrompt.ts`, `reviewCopy.ts`, `reviewStageReader.ts`, `reviewDefaults.ts` em `packages/api/src/application/services/review/`; `AgentChoice` existente.
- **Produz:**
  - `reviewFixBatchParser.ts`: `parseFixBatches(markdown: string): { readable: true; batches: ParsedFixBatch[] } | { readable: false; reason: string }`, `ParsedFixBatch = { position; number; label; complexity: FixComplexity | null; findings: string; dependsOn: number[] }` (já ordenado; `findings` cortado em 200)
  - `reviewFixChoices.ts`: `FIX_TYPES` (ordem da RN-01), `FixType`, `WHOLE_REPORT_LABEL = "(padrão)"`, `resolveBatchChoice({ label, fixes })`, `fixDefaults({ lastCycle })` → `{ default; byType }`
  - `reviewPrompts.ts`: `batchStartPrompt`, `batchContinuePrompt`, `batchCaveatsPrompt`, `batchRetryPrompt` (`{ reportPath, batchNumber }`)
  - `reviewStageReader.ts`: `readStage(..., { expectedBatch: number | null; legacy: boolean })`
  - `reviewCopy.ts`: `stageNotUpdatedReason({ stagePath, batch?: { number; label } })`

## Mini-tarefas

- [x] **02.1 — Leitor da tabela de lotes com fixtures reais**
  - **Arquivos:** `packages/api/src/application/services/review/reviewFixBatchParser.ts` (criar; dividir em `reviewFixBatchOrder.ts` se passar de 100 linhas), `reviewFixBatchParser.test.ts` (criar), `packages/api/src/application/services/review/__fixtures__/` (criar: cópias de `docs/specs/publicacao-com-commits-e-pr/reviews/review-001.md`, `docs/specs/revisao-na-execucao-direta/reviews/review-003.md` e de um relatório anterior a `802f2eb`)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-01g, V-01h, V-01i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewFixBatchParser.test.ts` passa
- [x] **02.2 — Tipos, resolução e padrões**
  - **Arquivos:** `reviewFixChoices.ts` (criar), `reviewFixChoices.test.ts` (criar), `reviewDefaults.ts` (alterar para delegar o Padrão)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewFixChoices.test.ts` passa
- [x] **02.3 — Instruções por lote e motivo de falha**
  - **Arquivos:** `reviewPrompts.ts`, `reviewRetryPrompt.ts`, `reviewCopy.ts` (alterar; criar `reviewBatchPrompts.ts` se `reviewPrompts.ts` passar de 100 linhas), `reviewPrompts.test.ts`, `reviewRetryPrompt.test.ts` (alterar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` passa
- [x] **02.4 — `lote: N` no leitor de etapa**
  - **Arquivos:** `reviewStageReader.ts`, `reviewStageReader.test.ts` (alterar)
  - **Testes:** V-03f, V-03g, V-03h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewStageReader.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros (os chamadores existentes passam `{ expectedBatch: null, legacy: true }`)

## Detalhes de implementação
O parser localiza o título "Prompt de correção" e a tabela com as colunas exatas `Lote | Tipo | Complexidade | Achados | Tarefas | Depende de` (veja o formato em `.claude/skills/spec-conformance/references/report-template.md`). A ordem de execução é a da tabela, adiantando um lote só quando um anterior depende dele (ordenação topológica estável). Comente a regex do formato de tipo (é o caso aceito pelas regras de código).

### Arquivos relevantes
- `docs/specs/*/reviews/review-*.md`: os 9 relatórios com tabela de lotes.
- `packages/api/src/application/services/review/reviewStageReader.ts`: parsing atual de `etapa:`.

### Arquivos afetados
- Listados nas mini-tarefas.

### Decisões relacionadas
- DEC-02 (tabela estrita, Relatório inteiro como saída), DEC-04 (`lote: N`).

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-01a: fixture `publicacao…/review-001.md` (3 lotes, lote 3 depende do 1) → ordem 1, 2, 3 com tipo, complexidade e dependências lidas
- [ ] V-01b: lote 2 depende do 3 → ordem 1, 3, 2 (B-03)
- [ ] V-01c: dependência em ciclo (1→2→1) → ilegível (B-04)
- [ ] V-01d: "Depende de" cita lote 9 inexistente → ilegível (B-04)
- [ ] V-01e: número de lote repetido ou 0 → ilegível
- [ ] V-01f: tipo `back end` ou `1api` ou com 33 caracteres; complexidade `huge` → ilegível
- [ ] V-01g: 31 lotes → ilegível; 30 lotes → legível; fixture anterior a `802f2eb` (sem tabela) → ilegível; fixture `revisao-na-execucao-direta/review-003.md` → 1 lote
- [ ] V-01h: tipo "Backend" → `backend` (B-02); complexidade "—" → `null`
- [ ] V-01i: achados com 250 caracteres e com `$(rm -rf)`/`../` → texto devolvido intacto, cortado em 200, sem interpretação (NFR-02)
- [ ] V-02a: lote `refactor` com escolha própria → a escolha própria
- [ ] V-02b: lote `backend` sem escolha própria e lote `database` (fora da RN-01) → o Padrão
- [ ] V-02c: lote `(padrão)` (Relatório inteiro) com `backend` próprio presente → o Padrão
- [ ] V-02d: `fixDefaults` sem ciclo → Padrão Claude Code · Opus · Máximo, nenhum tipo; ciclo antigo (só `executor_*`) → Padrão = Execução
- [ ] V-02e: ciclo novo com Padrão Codex · gpt-5 · Alto, `refactor` `chosen = true` e `database` `chosen = false` → Padrão Codex, só `refactor` em `byType`
- [ ] V-03a: instrução inicial do lote 2 → cita "lote 2", o caminho do relatório, "rode as verificações do lote", "etapa: review" e "lote: 2"; não contém tipo nem achados
- [ ] V-03b: instrução de continuação para a mesma sessão → cita o novo número de lote
- [ ] V-03c: instrução de ressalvas por lote → mantém o texto de ressalvas de hoje com o número do lote
- [ ] V-03d: Relatório inteiro → igual ao texto de hoje (oráculo: snapshot atual de `reviewPrompts.test.ts`)
- [ ] V-03e: `stageNotUpdatedReason` com lote 2 backend → "A sessão de correção do lote 2 (backend) terminou sem atualizar docs/specs/x/reviews/etapa.md."; sem lote → texto de hoje
- [ ] V-03f: `etapa: review` + `lote: 2` com lote esperado 2 → aceito
- [ ] V-03g: `lote: 3` com esperado 2, e linha `lote` ausente com esperado 2 → recusado (B-09)
- [ ] V-03h: sem `lote` com `expectedBatch: null` (Relatório inteiro ou legado) → aceito

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Os testes existentes de prompts e do leitor continuam passando sem mudar oráculos.
- Typecheck e lint do pacote sem erros.

## Registro de execução
- 02.4: `pnpm --dir packages/api exec vitest run src/application/services/review/reviewStageReader.test.ts` passou (16 testes); `pnpm --dir packages/api typecheck` passou. `reviewStageLoader.ts` atualizado para fornecer `expectedBatch: null, legacy: true`, conforme exigido pelos chamadores existentes.
- Qualidade: `pnpm lint` passou; os novos e alterados arquivos TypeScript ficaram abaixo de 100 linhas.
- 02.2: `pnpm --dir packages/api exec vitest run src/application/services/review/reviewFixChoices.test.ts` passou (5 testes).
- 02.3: `pnpm --dir packages/api exec vitest run src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` passou (15 testes).
- 02.1: `pnpm --dir packages/api exec vitest run src/application/services/review/reviewFixBatchParser.test.ts` passou (12 testes); adicionadas as três fixtures reais.
