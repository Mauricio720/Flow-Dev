---
status: completed
title: Jornada e2e com dois tipos até Aprovada
type: test
complexity: medium
---

# Task 07: Jornada e2e com dois tipos até Aprovada

## Visão geral
Prova a feature ponta a ponta no navegador: escolha por tipo no início, revisão roteirizada que reprova com lotes de dois tipos, duas sessões de correção com o tipo, rodada 2 Aprovada. Confirma também que os specs vizinhos continuam passando.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/e2e-testing.md`) e a skill `e2e-environment` antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- V-13 (US-01 + US-02 + US-03 ponta a ponta), spec §24: spec Playwright passando sem `fixme`; `direct-execution-review` e `publication` continuam passando.

## Interfaces
- **Consome:** tudo das tasks 04 e 06; `FLOW_DEV_SESSION_FAKE_SCRIPT` e o roteiro de revisão usado em `apps/web/e2e/direct-execution-review.spec.ts`.
- **Produz:** `apps/web/e2e/review-fix-batches.spec.ts` e o roteiro que grava um relatório REPROVADO com lote backend e lote refactor e, na rodada 2, APROVADO.

## Mini-tarefas

- [x] **07.1 — Roteiro e seed da jornada**
  - **Arquivos:** roteiro do runtime falso usado pelos e2e de revisão (localize a partir de `apps/web/e2e/direct-execution-review.spec.ts`; alterar ou criar ao lado), seed em `apps/web/e2e/` (criar ou alterar)
  - **Testes:** V-13a (preparação)
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` roda sem erro e o roteiro grava `reviews/review-001.md` com a tabela de 2 lotes e `etapa.md` com `lote: N` (verificado pelo próprio spec em 07.2)
- [x] **07.2 — Spec Playwright da jornada e regressão vizinha**
  - **Arquivos:** `apps/web/e2e/review-fix-batches.spec.ts` (criar)
  - **Testes:** V-13a, V-13b
  - **Pronto quando:** `pnpm --dir apps/web test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts` passa sem skip; o spec de publicação (`apps/web/e2e/publication*.spec.ts`) passa

## Detalhes de implementação
Locators acessíveis (`getByRole`, `getByLabel`). O dialog do terminal abre sozinho e cobre a tela (memória `terminal-dialog-issue-13-status`): feche-o antes de ler a etapa. Spec pulado não conta como verificado.

### Arquivos relevantes
- `apps/web/e2e/direct-execution-review.spec.ts`: jornada de revisão a espelhar.
- Skill `e2e-environment`: porta 3100, GitHub falso, worker de sessões.

### Arquivos afetados
- Listados nas mini-tarefas.

### Decisões relacionadas
- Nenhuma além das da spec.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-13a: operadora inicia a revisão com `refactor` = Claude Code · Sonnet · Baixo → resumo mostra "Correções" com Padrão e refactor; revisão roteirizada reprova com lote 1 backend e lote 2 refactor → a etapa mostra o título do lote 1 (backend) e depois do lote 2 (refactor), e o terminal abre "Correção da revisão · backend" e depois "Correção da revisão · refactor" · UI + API + banco e2e + runtime roteirizado
- [x] V-13b: após o lote 2 → rodada 2 Aprovada; a rodada 1 lista os dois lotes como "Concluído"

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- V-13 passando sem `fixme`; specs vizinhos verdes.

## Registro de execução

- 2026-11-28 · 07.1: `pnpm --dir apps/web e2e:prepare` ok (banco `flow_dev_e2e` recriado com a 0063). Roteiro em `apps/web/e2e/fixtures/reviewFixBatchScripts.ts`: a revisão grava `docs/specs/login/reviews/review-001.md` REPROVADO com a tabela de 2 lotes (1 backend, 2 refactor) e `etapa: execute`; espera a mensagem da rodada 2 e grava `review-002.md` APROVADO. A correção (`fixBatchScript(N)`) diz "Corrigindo o lote N.", espera uma mensagem da operadora e grava `etapa: review` + `lote: N`. Como as duas sessões de correção leem o mesmo arquivo de roteiro (`review_execute-<hash>.json`), o spec troca o roteiro entre os lotes enquanto a sessão backend está pausada (mesmo padrão do `plan-run.spec.ts`). `writeSessionScript` aceita o propósito `review_execute` (`fixtures/sessionScript.ts`). Seed: `workSeed.approvedWork(..., { route: "tech_spec" })` + `workSeed.taskSet` com 2 tarefas concluídas. Comprovado pelo spec da 07.2 (log do worker: `batch_started` 1 backend → `batch_finished` → `batch_started` 2 refactor → `batch_finished` → `stage_read` rodada 2 `aprovada`).
- 2026-11-29 · 07.2: `apps/web/e2e/review-fix-batches.spec.ts` (V-13a + V-13b numa jornada): escolhe `refactor` = Claude Code · Sonnet · Baixo, confere o resumo "Correções: Padrão Claude Code · Opus · Máximo; refactor Claude Code · Sonnet · Baixo", o título "Rodada 1 · Corrigindo lote 1 de 2 (backend) com Claude Code", abre pelo "Ver terminal" a aba "Correção da revisão · backend", libera o lote, confere o título do lote 2 (refactor) e a aba "Correção da revisão · refactor", e termina em "Aprovada na rodada 2" com os dois lotes da rodada 1 "Concluído".
  - Corrida corrigida no próprio teste: o roteiro do lote 2 só é gravado depois que a sessão backend mostra "Corrigindo o lote 1." (antes, sob carga, ela às vezes lia o roteiro do lote 2 e gravava `lote: 2`). O "Ver terminal" é clicado só quando mostra "Em andamento" (a lista de sessões do trabalho chega um pouco depois do passo).
  - `test.slow()` só no V-13, com o aval da operadora (2026-11-29): a jornada tem 4 turnos de agente com polling de 3 s. Sozinha leva 21–27 s; com 3 specs em paralelo, 29–34 s, acima do limite padrão de 30 s.
  - Fora dos arquivos listados, com o aval da operadora: `apps/web/e2e/direct-execution-review.spec.ts` já falhava na main desde `dfce6d0`, que encerra sozinha a sessão de execução direta depois do turno pós-critérios. Saíram o diálogo "Há 1 sessões abertas" e o "Encerrar" da aba Execução direta; entraram a espera pela sessão "Encerrada" antes de iniciar a revisão e a conferência da aba "Execução direta … Encerrada".
  - Pronto quando, comando literal, 2 rodadas: `pnpm --dir apps/web test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts` → 2 passed, 0 skipped (V-13 em 26,6 s e 23,9 s); `pnpm --dir apps/web test:e2e e2e/publication.spec.ts` → 1 passed, 0 skipped. `pnpm --dir apps/web typecheck` e `lint` sem erros.
  - Instabilidades vizinhas, anteriores a esta tarefa, vistas só com os 3 specs juntos (o V-13 passou 5 de 5 nesse cenário depois da correção): (a) `publication.spec.ts` dá `deadlock detected` na limpeza em ~2 de 8 rodadas, porque `WorkSeed.purge` faz `ALTER TABLE … DROP CONSTRAINT` e desliga triggers dentro da transação, e duas limpezas simultâneas se travam; (b) o V-14a passa de 30 s no último clique em ~2 de 8 rodadas (sozinho leva ~23 s). Nenhuma das duas foi alterada.
