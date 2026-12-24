---
title: "Revisão de conformidade 002: Um trabalho por máquina, com troca explícita"
type: test
complexity: medium
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 002: Um trabalho por máquina, com troca explícita

> **Data:** 2026-12-24 · **Escopo:** correções da review-001 e tudo o que elas tocaram (feature inteira, não commitada) · **Intervalo:** `e3f3885...` árvore de trabalho
> **Spec:** `docs/specs/trabalho-por-maquina/spec.md` · **Registro conferido:** `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

O comportamento está certo em todos os 12 achados da review-001, e nenhum requisito está ausente. Resta um achado importante: a trava do envio de anexos funciona, mas nenhum teste a prova. Removi a trava numa cópia do projeto e tudo continuou passando. É uma correção pequena, só de teste.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 1 | 3 | 2 |

## Correções da review-001

| Achado | Resultado | Evidência |
|---|---|---|
| B-1 Revisão sem trava | ✅ Corrigido | `reviewComposition.ts:54`; sem a trava, V-02c falha |
| B-2 Perguntas e permissões sem trava | ✅ Corrigido | `sessionInteractionComposition.ts` usa `machineControl`; sem ela, V-02a falha; Telegram aceito em V-03c |
| B-3 Leitura da revisão da execução | ✅ Corrigido | `executionReviewReader.ts:43`; sem a correção, V-03a falha |
| B-4 Conta de IA visível a leitores | ✅ Corrigido | `workAccountService.ts` volta a exigir a operadora; leitor recebe `FORBIDDEN`; sem isso, V-02e e V-06f falham |
| B-5 Testes ausentes ou ocos | ✅ Corrigido | Os 17 casos existem, com routers e composições reais, duas conexões na corrida e git real; exceção no anexo (I-1) |
| I-1 Anexo recusado sem o nome | 🟡 Código corrigido, teste parcial | 412 com o nome da dona; o teste finge o envio (I-1 abaixo) |
| I-2 Branch reescrita no GitHub | ✅ Corrigido | `gitRemoteBranchReader.ts:30`; sem o `+`, os dois casos novos falham |
| I-3 Logs incompletos | ✅ Corrigido | Ações reais em `refused`; um `claimed` depois da transação; efeito colateral em M-1 |
| M-1 Falta de credencial | ✅ Corrigido | `gitRemoteFailure.ts:8` e teste |
| M-2 Arquivos longos | ✅ Corrigido | 100 linhas cada |
| M-3 Documentação | ✅ Corrigido | Seção 16, REQ-027, histórico e `MIGRATION.md:32` |
| M-4 Duplicação | ✅ Corrigido | `findVerifiedCheckout` é a única leitura da pasta |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` · `pnpm --dir apps/web typecheck` | exit 0 · exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso em `useConversationScroll.ts:10` (não alterado) | ✅ |
| API integração, 47 arquivos criados ou alterados | exit 0 · 192 passed | ✅ |
| API integração, 59 arquivos existentes ligados ao código alterado | exit 0 · 269 passed | ✅ |
| API unidade, 19 arquivos | exit 0 · 101 passed | ✅ |
| Web unidade, 13 arquivos | exit 0 · 103 passed | ✅ |
| `test:e2e work-transfer.spec.ts` | 1ª vez falhou por estourar 30 s, com outras suítes rodando ao mesmo tempo; sem essa carga, 3 de 3 passaram (16 a 19 s) | ✅ |
| `test:e2e` `worktree-choice`, `publication`, `regression-cycle` | exit 0 · 1 passed em cada | ✅ |
| `test:e2e session-conversation.spec.ts`, 4 testes, um por vez com `-g` | exit 0 · 1 passed em cada | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhum arquivo longo, dependência ou teste desligado; 5 avisos são a palavra "todo" | ✅ |
| Remoção de 6 correções numa cópia em `/tmp`, depois apagada | 5 detectadas por 7 testes que falham; a trava do anexo não é detectada | ❌ (I-1) |

A suíte completa e o e2e completo não rodaram: ficam para a Regressão. O banco de e2e é o preparado na review-001; nenhuma migration mudou desde então.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-003, NFR-01 | ✅ | V-01a a V-01g |
| REQ-004 | 🟡 | V-02a a V-02i pelos routers; falta a prova do anexo (I-1) |
| REQ-005 | ✅ | V-03a, inclusive a revisão da execução |
| REQ-006 | ✅ | V-11b a V-11d, V-03g |
| REQ-007, REQ-008 | ✅ | V-03b com o worker da dona; V-03c |
| REQ-009 a REQ-012, REQ-014, REQ-020 | ✅ | V-04, V-05, V-11 |
| REQ-013, REQ-015, NFR-02, NFR-03 | ✅ | `remote-branch-reader.test.ts`, `gitRemoteFailure.test.ts` |
| REQ-016 a REQ-019, REQ-021, REQ-022 | ✅ | V-05e a V-05g, V-06, V-07 |
| REQ-023 a REQ-027 | ✅ | V-08, V-09 |
| REQ-028, REQ-029 | ✅ | V-10a a V-10h, com dados e volta da migration |
| NFR-04 | ✅ | V-11k |
| US-01 | 🟡 | Só pelo anexo (I-1) |
| US-02 a US-05 | ✅ | V-04 a V-06, V-08, V-09, V-12 |
| B-01 a B-12 (casos de borda) | ✅ | B-05 com branch reescrita; B-10 em V-02i |
| §9 "não muda" | ✅ | V-02h, V-03f, V-09e |
| DEC-01 a DEC-06 | ✅ | DEC-02 agora vale para Revisão e respostas |
| §19 logs | 🟡 | Leitura também gera `refused` (M-1) |
| §20 e §24 documentação | ✅ | |
| Fora de escopo | ✅ | `workAccounts.get` voltou ao comportamento anterior para leitores |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Limites de linhas, sem comentários, até 3 parâmetros (`code-standards.md`) | ✅ | |
| Camadas de backend (`layered-backend`) | 🟡 | Regra da posse repetida na composição (M-2) |
| Rotas e erros tRPC (`trpc-nextjs`) | ✅ | |
| Testes provam o efeito (`software-testing`) | 🟡 | I-1 |
| Sem dependências novas nem testes desligados | ✅ | |

## Achados

### I-1 (Importante) — Nenhum teste prova a trava do envio de anexos
- **Onde:**
  - `packages/api/test/terminal-attachment-routes.test.ts:95` — `mocks.current = { upload: async () => { throw new TaskError("work_on_other_machine", …) } }`
- **Contra:** REQ-004, V-02a ("anexar arquivo (rota HTTP)") e a matriz da seção 23 ("rota de anexos + Postgres, duas máquinas") · task_03 · 03.1
- **Problema:** o caso substitui o envio inteiro por um erro pronto. Ele prova a tradução para 412, mas não que o envio é recusado; "nenhum anexo gravado" é sempre verdade, porque o serviço nunca roda. Ao tirar a trava de `terminalAttachmentComposition.ts`, os testes de anexo, de ações da sessão e de ciclos continuaram passando.
- **Correção esperada:** o caso usa `createTerminalAttachmentService` com `hostId` de `notebook` e a posse gravada para `casa`. A resposta da rota é 412, com motivo e nome, e nenhum anexo existe no banco. O código de produção não precisa mudar.
- **Teste de regressão:** o próprio caso, que deve falhar quando a composição usa `createWorkAuthorization` no lugar de `createMachineBoundAuthorization`.
- **Conferência:** `grep -c 'throw new TaskError("work_on_other_machine"' packages/api/test/terminal-attachment-routes.test.ts` → `0`; e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/terminal-attachment-routes.test.ts` → passa.

### M-1 (Menor) — Ler a troca automática de conta registra uma recusa
- **Onde:**
  - `packages/api/src/application/services/agent-accounts/accountFailoverService.ts:56` — `canOperate` chama a autorização com trava, com a ação `account_failover.read_check`
- **Contra:** seção 19 (`work_machine.refused` é a recusa de uma ação); REQ-005 · task_03 · 03.3
- **Problema:** abrir o trabalho em outra máquina grava uma recusa que ninguém tentou. Isso confunde quem procura no log uma ação barrada.
- **Correção esperada:** a leitura responde `canEdit: false` fora da dona sem gerar `refused`; `set` continua recusando e registrando.
- **Teste de regressão:** em `notebook`, com dona `casa`: ler devolve `canEdit: false` e nenhum `[work_machine.refused]`; `set` registra `account_failover.set`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-planning-accounts.test.ts test/account-failover-router.test.ts` → passa com o caso novo.

### M-2 (Menor) — Regra da posse repetida na composição da revisão da execução
- **Onde:**
  - `packages/api/src/infra/executionReviewComposition.ts` — `createExecutionReviewReadAuthorization` compara `machine.hostId` e lança `work_on_other_machine`
- **Contra:** skill `layered-backend` (regra fora de `infra`) e DEC-02 (a trava mora em `MachineBoundAuthorization`) · task_03 · 03.1
- **Problema:** existe só para evitar o log na leitura, mas cria uma segunda versão da regra. Se a trava mudar, a leitura pode divergir.
- **Correção esperada:** uma só regra em `application/services/machines`, com uma forma de conferir sem registrar recusa, usada por esta leitura e pela de M-1.
- **Teste de regressão:** não se aplica; V-03a em `execution-review-router.test.ts` continua passando.
- **Conferência:** `grep -c "machine.hostId" packages/api/src/infra/executionReviewComposition.ts` → `0`; e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-router.test.ts` → passa.

### M-3 (Menor) — A mesma recusa tem dois textos
- **Onde:**
  - `packages/api/src/controllers/terminalAttachmentController.ts:14` — "Este trabalho está em andamento em casa."
  - `packages/api/src/application/services/machines/machineErrorCatalog.ts:18` — "Este trabalho está em casa. Traga-o para esta máquina antes de agir."
- **Contra:** consistência do contrato de erro da seção 15 · task_03 · 03.1
- **Problema:** no anexo, a mensagem não diz o que fazer, e "em andamento" sugere algo rodando, o que pode não ser verdade.
- **Correção esperada:** o anexo usa a mensagem do catálogo.
- **Teste de regressão:** o caso de I-1 espera o texto do catálogo.
- **Conferência:** `grep -rn "Este trabalho está em andamento em" packages/api/src` → nenhuma saída.

## O que depende de você
- **Verificação manual, depois das correções:** duas máquinas físicas no mesmo banco, com credencial real do GitHub: trazer um trabalho com commits enviados; depois, desligar a rede da dona com um agente rodando, forçar a troca após 2 minutos e conferir que o agente antigo para quando a rede volta. (da review-001)
- **Conferir as duas premissas de `_tasks.md`:** revisão da execução encerrada na troca forçada, com nova sessão na nova dona; planejamento, plano e contas bloqueados fora da dona (P-02). O código segue as duas. (da review-001)

## Falhas preexistentes
- `session-conversation.spec.ts` com os 4 testes em paralelo estoura 30 s, como registrado na review-001; não repeti em paralelo. A `main` corrige a causa em `c069e63`, ainda fora desta branch. Integre a `main` antes da Regressão: a mesma lentidão deixa `work-transfer.spec.ts` sem folga quando a máquina está carregada.

## Divergências entre o relatório do implementador e a evidência
- `correcoes-001.md`, I-1, diz que o teste verifica "nenhum anexo gravado" → o envio é fingido, então a verificação não pode falhar (I-1).
- `correcoes-001.md`, B-5, diz que sem a trava da autorização os casos de recusa falham → vale para os demais casos, não para o anexo.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | medium | I-1, M-3 | task_03 | — |
| 2 | backend | low | M-1, M-2 | task_03 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — Prova da trava de anexos · test · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/trabalho-por-maquina/reviews/review-002.md` (I-1 e M-3), `.agents/rules/code-standards.md` e a skill `software-testing`.
> 1. **M-3** (task_03 · 03.1) — `packages/api/src/controllers/terminalAttachmentController.ts`: usar a mensagem de `machineErrorCatalog.ts` para `work_on_other_machine`. Conferência: `grep -rn "Este trabalho está em andamento em" packages/api/src` → nenhuma saída.
> 2. **I-1** (task_03 · 03.1) — `packages/api/test/terminal-attachment-routes.test.ts`: trocar o envio fingido pelo serviço real, criado por `createTerminalAttachmentService` com `hostId` de `notebook`, e a posse gravada para `casa`; esperar 412, motivo, texto do catálogo com `casa` e nenhum anexo no banco (REQ-004, V-02a). Conferência: `grep -c 'throw new TaskError("work_on_other_machine"' packages/api/test/terminal-attachment-routes.test.ts` → `0`; e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/terminal-attachment-routes.test.ts` → passa.
> 3. Prove que o caso detecta o defeito: troque temporariamente a autorização de `packages/api/src/infra/terminalAttachmentComposition.ts` por `createWorkAuthorization`, mostre a falha e desfaça.
>
> Restrições: arquivos ≤ 100 linhas (o de teste já está no limite; divida se preciso), sem comentários, sem `TEST_DATABASE_URL`, sem suíte completa.
> Ao terminar, rode e mostre a saída das conferências e de `pnpm --dir packages/api typecheck`.

### Lote 2 — Leitura fora da dona sem log e sem regra repetida · backend · low

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/trabalho-por-maquina/reviews/review-002.md` (M-1 e M-2), a seção 19 e a DEC-02 da spec, `.agents/rules/code-standards.md` e a skill `layered-backend`.
> 1. **M-2** (task_03 · 03.1) — `packages/api/src/infra/executionReviewComposition.ts`: tirar a comparação da máquina e usar a regra de `packages/api/src/application/services/machines/`, com uma forma de conferir sem registrar recusa. Conferência: `grep -c "machine.hostId" packages/api/src/infra/executionReviewComposition.ts` → `0`; e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-router.test.ts` → passa.
> 2. **M-1** (task_03 · 03.3) — `packages/api/src/application/services/agent-accounts/accountFailoverService.ts`: a leitura usa a mesma forma sem registro; `set` continua recusando e registrando. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-planning-accounts.test.ts test/account-failover-router.test.ts` → passa com o caso novo.
>
> Restrições: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários; nenhuma ação bloqueada perde a trava nem o registro.
> Ao terminar, rode e mostre a saída das conferências, de `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine` e de `pnpm --dir packages/api typecheck`.
