---
status: completed
title: Jornadas ponta a ponta do QA
type: test
complexity: medium
---

# Task 06: Jornadas ponta a ponta do QA

## Visão geral
Prova as partes conectadas (contrato, imagem autorizada, diálogo) com um e2e novo sobre um ciclo semeado, e ajusta o e2e roteirizado da Issue #16 existente para o relatório recolhido. Skill obrigatória: `e2e-environment`; regras: `.claude/rules/e2e-testing.md`.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar; aplique as skills obrigatórias indicadas abaixo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- US-01 a US-03 ponta a ponta.
- REQ-019 no ciclo real roteirizado: o roteiro grava "## Resumo" e um documento de bug.
- Não muda (§9): ciclo roteirizado continua passando; imagens só pela rota autorizada.
- Definição de pronto (§24): `qa-cycle.spec.ts` verde, sem `test.fixme`, sem aumentar timeout.

## Interfaces
- **Consome:** tudo das tasks 03–05; runtime roteirizado e seeds de `apps/web/e2e`.
- **Produz:** seed de ciclo de QA com duas rodadas, versões de relatório e de bugs e imagens.

## Mini-tarefas

- [x] **06.1 — Ciclo semeado: resumo, Bugs, detalhes e diálogo**
  - **Arquivos:** `apps/web/e2e/qa-cycle.spec.ts` (alterar: novo teste) ou `apps/web/e2e/qa-bugs.spec.ts` (criar, se o arquivo atual passar do tamanho razoável), seed em `apps/web/e2e/` (criar, seguindo os helpers de seed existentes)
  - **Testes:** V-13a, V-13b, V-13c
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e o Playwright só deste teste passam (sem skip)
- [x] **06.2 — e2e roteirizado da Issue #16 com relatório recolhido**
  - **Arquivos:** `apps/web/e2e/qa-cycle.spec.ts` (alterar asserções do e2e roteirizado da Issue #16), roteiro do runtime roteirizado usado pelo e2e roteirizado da Issue #16 (alterar: grava "## Resumo" e um documento de bug)
  - **Testes:** V-14a
  - **Pronto quando:** Playwright de `qa-cycle.spec.ts` inteiro passa, sem `test.fixme` e sem mudar timeout

## Detalhes de implementação
Use `getByRole`/`getByLabel` (regra e2e). O teste é independente: semeia e limpa o próprio ciclo. A memória da #16/#38 registra que os e2e de Revisão/QA podem estourar 30 s em paralelo: e2e roteirizado da Issue #16 só troca asserções; a cobertura nova fica no teste semeado.

### Arquivos relevantes
- `apps/web/e2e/qa-cycle.spec.ts`, skill `e2e-environment`.

### Decisões relacionadas
- Risco "e2e roteirizado da Issue #16 mais lento" (spec §21).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-13a: ciclo semeado, rodada 1 reprovada → aba Rodadas mostra "Reprovada", contagens e as duas seções; "Ver relatório completo" recolhido e abre o relatório · UI + API + Postgres do e2e
- [x] V-13b: sub-aba Bugs → cartão com "Verificado" e "Achado na rodada 1 · atualizado na rodada 2" · UI + API + Postgres do e2e
- [x] V-13c: abrir o cartão → miniatura carregada pela rota autorizada; acionar amplia no diálogo; Esc fecha · UI + API + Postgres do e2e
- [x] V-14a: ciclo real roteirizado (e2e roteirizado da Issue #16) → bug e captura vistos depois de abrir "Ver relatório completo"; teste passa no tempo padrão · UI + API + worker + runtime roteirizado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `qa-cycle.spec.ts` (e o spec novo, se criado) verdes, sem `test.fixme`, sem aumentar timeout nem reduzir workers.
- Ao final da feature: `pnpm --dir packages/api test`, `test:integration`, `pnpm --dir apps/web test`, `pnpm typecheck` e `pnpm lint` verdes (rodados uma vez).

## Registro de execução

### 2026-12-09
- 06.1: `pnpm --dir apps/web e2e:prepare` + `pnpm --dir apps/web test:e2e e2e/qa-bugs.spec.ts` → 3 passaram, 0 skipped.
  - Na primeira execução depois do `e2e:prepare` (`next dev` frio), V-13c falhou uma vez: a rota `/api/qa-images/[imageId]` respondeu em 5,9 s, depois do prazo de 5 s da asserção (o 404 no trace veio da limpeza do seed). A rota já está em `warmUpServer.ts`. Nas execuções seguintes passou, isolado e junto. Nenhum timeout nem número de workers foi alterado.
  - Spec novo `e2e/qa-bugs.spec.ts`, para `qa-cycle.spec.ts` não passar de 100 linhas. Seed em `e2e/fixtures/qaBugsSeed.ts`, com `qaBugsDocuments.ts` (conteúdo das duas rodadas) e `pngImage.ts` (captura 800×500, para provar o tamanho real no diálogo).
- 06.2: `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts` → 1 passou (17,9 s). Os dois specs juntos → 4 passaram (e2e roteirizado em 25,4 s, perto dos 30 s do padrão).
  - Roteiro em `e2e/fixtures/qaCycleScripts.ts`: a rodada 1 grava "## Resumo" e `docs/qa/bugs/BUG-20261129-entrar-escrito-entar.md`.
  - Além de abrir "Ver relatório completo", o teste confere "1 bug nesta rodada · 1 aberto" e a seção "Resumo", que só aparecem se a captura real do roteiro chegou à leitura. Helper `expectRejectedRound` mantém o teste em até 30 linhas.
- Gates finais: `pnpm --dir packages/api test` → 1206 passaram; `test:integration` → 1452 passaram, 5 skipped; `pnpm --dir apps/web test` → 1113 passaram, 2 falharam em `ReviewRetryField.test.tsx` (as mesmas já registradas na task_05 como presentes no HEAD `da6a5a8`; fora do escopo); `pnpm typecheck` e `pnpm lint` sem erros.
- Fora da lista de arquivos: `spec.md` §24 passa a citar `qa-bugs.spec.ts` como o lugar do V-13.
