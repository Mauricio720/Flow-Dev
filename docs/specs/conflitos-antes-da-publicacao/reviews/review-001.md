---
title: "Revisão de conformidade 001: Conflitos com a base resolvidos antes da publicação"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 5
---

# Revisão de conformidade 001: Conflitos com a base resolvidos antes da publicação

> **Data:** 2026-12-29 · **Escopo:** feature inteira (9 tarefas, 33 mini-tarefas), mudanças não commitadas · **Intervalo:** `c596246` + pasta de trabalho (183 arquivos)
> **Spec:** `docs/specs/conflitos-antes-da-publicacao/spec.md`, `_tasks.md` e `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `apps/web/AGENTS.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `software-testing` e `e2e-environment`

Nos caminhos abaixo, `A/` é `packages/api/src/application/services/`, `I/` é `packages/api/src/infra/` e `T/` é `packages/api/test/`. Os demais partem da raiz.

## Veredito: REPROVADO

O caminho principal existe, mas a proteção do trabalho sem commit falha em casos reproduzidos com git real: a restauração não desfaz o que a sessão fez, uma aplicação que falha no meio não é desfeita, e um arquivo com marcas de conflito pode ser aceito. Além disso, a migration 0079 quebra 3 testes existentes, as cópias de segurança nunca são apagadas, a jornada V-12 falhou nas duas execuções, e cerca de 40 casos atribuídos às tarefas 05, 06 e 07 não existem ou usam dublês no lugar da regra.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 7 | 8 | 6 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/conflitos-antes-da-publicacao` | 9 `completed`, 33/33, validação OK | ✅ |
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso em `useConversationScroll.ts`, arquivo que este trabalho não alterou | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | 203 arquivos, 1294 passaram | ✅ |
| `pnpm --dir packages/api exec vitest run` (review, automation, publication, worktrees, github, terminal) | 79 arquivos, 455 passaram | ✅ |
| Integração, 113 arquivos ligados à mudança | 479 passaram, 2 falharam | ❌ |
| Repetição dos 2 arquivos que falharam | `automation-session-stop-journey` passou (instável sob carga); `task-publications-migration` falhou de novo | ❌ B-4 |
| Integração, os outros 26 arquivos de migration | 68 passaram, 2 falharam em `terminal-tracking-migration` | ❌ B-4 |
| `scan_diff.py --worktree --max-lines 100` | 183 arquivos; tamanho e comentário confirmados em M-5; sem dependência nova | — |
| Reproduções com git real, fora do repositório | ver B-1, B-2, B-3, I-1, I-2, I-4, I-6 | ❌ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| Os 5 e2e dos fluxos alterados, em um só comando | 5 falharam por tempo | ❌ |
| `regression-cycle` e `automation-direct`, sozinhos | 1 passou em cada: instáveis no lote | ✅ |
| `base-conflicts` (V-12), sozinho | falhou de novo | ❌ B-7 |
| `publication` e `automation`, sozinhos | falharam de novo, com o servidor concluindo o fluxo | ❌ ver "O que depende de você" |

A suíte completa e o e2e completo não rodaram, por pedido. A Regressão roda a suíte.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | 🟡 | Funciona com o clone na branch padrão (`T/worktree-base-start.test.ts`). Em outra branch, a worktree nasce atrasada: I-2 |
| REQ-002 | ✅ | V-01c a V-01f em `T/worktree-base-start.test.ts` |
| REQ-003 | 🟡 | Aviso existe (`T/worktree-base-start-view.test.ts`, `WorktreeChoiceSection.test.tsx`), mas não aparece no caso de I-2 |
| REQ-004 | 🟡 | Integra no início, após correção e na nova tentativa. A nova tentativa só tem teste com dublê: B-6 |
| REQ-005 | 🟡 | Integra sem IA (`T/base-integrator-begin.test.ts`), sem desfazer falha no meio: B-2 |
| REQ-006 | ✅ | `A/review/regressionIntegrationStep.ts:15`; `T/regression-integration-open.test.ts` |
| REQ-007 | ✅ | `A/review/cycleProfiles/regressionIntegrationPrompt.ts`; V-06a a V-06c. O formato da etapa está incompleto: I-3 |
| REQ-008 | 🟡 | Reaproveita as perguntas de sessão; V-05g não existe: B-6 |
| REQ-009, BR-04, DEC-04 | ❌ | Marcas de conflito aceitas em dois casos: B-3 |
| REQ-010, BR-03, B-06 | ❌ | B-1 e B-2 |
| REQ-011 | ✅ | `regressionRules.ts:17` (V-05j); V-11a, V-11b |
| REQ-012, B-07 | ✅ | V-05b; `T/base-branch-source.test.ts` |
| REQ-013 | ✅ | `BaseIntegrationSummary.tsx`; V-11c, V-11d. A leitura de duas rodadas no banco (V-05x) falta: B-6 |
| REQ-014, REQ-015, REQ-016 | 🟡 | `A/publication/publicationService.ts:39-41`. Testes só com conferência fixa: B-6. Mensagem errada com base inválida: I-7 |
| REQ-017 | 🟡 | Implementado; V-07a não prova que a Regressão continua `current`: B-6 |
| REQ-018 | 🟡 | Regras V-08a, V-08b e V-08g; faltam V-08c a V-08f. Sem worktree, decide errado: I-5 |
| REQ-019, BR-06, NFR-02 | 🟡 | `I/worktrees/gitPullRequestMerge.ts` sem teste com git; não funciona com remoto de outro nome: I-6 |
| REQ-020 | 🟡 | V-09g na Regressão; V-09f, na publicação, não existe: B-6 |
| REQ-021 | 🟡 | A publicação diz; a rodada da Regressão, não: M-4 |
| REQ-022 | 🟡 | Um registro por momento. Início sem data de término e campos nunca preenchidos: M-2 |
| REQ-023 | 🟡 | `publicationOpenedCheck`, V-11l. V-10g a V-10i só com dublê: B-6 |
| BR-01 | 🟡 | `A/worktrees/workBaseBranch.ts`, sem V-07e: B-6 |
| BR-02, DEC-03 | 🔀 | Mudança pendente vira commit quando o conflito não está nos commits: I-1 |
| BR-05 | ✅ | `A/review/integrationReport.ts:4`; V-04c |
| BR-07 | 🟡 | V-11j na tela. A recusa no servidor (V-05y) não tem teste: B-6 |
| B-01, B-02, B-03 | ✅ | `T/base-integrator-begin.test.ts`, `T/base-integrator-check.test.ts:56`. I-4 aumenta a janela de B-02 |
| B-04, B-08 | ✅ | V-02d, V-02e |
| B-05, B-09, B-10 | 🟡 | Sem V-05q, V-05l, V-05o e V-05p: B-6 |
| NFR-01 | 🟡 | Cálculo neste repositório: 123 ms. A aplicação leva mais 20,6 s: I-4 |
| NFR-03 | ❌ | B-2 |
| NFR-04 | ✅ | V-11k |
| DEC-01, DEC-02 | ✅ | Papel `integrate` no ciclo; `gitMergeCalculation.ts` sobre commit temporário |
| §14, referências apagadas | ❌ | B-5 |
| §18 | ✅ | Git sem shell; títulos de PR fora do pedido (`T/pull-request-warnings.test.ts`) |
| §19 | 🟡 | M-2 |
| §20, migration e documentos | 🟡 | Aplica e reverte; `PRODUCT.md` e DEC-05 atualizados. Quebra testes de migrations antigas: B-4 |
| Não muda: clone da operadora | ✅ | `T/base-integrator-check.test.ts`, V-09g |
| Não muda: motivos de Revisão e Regressão antes da base | 🟡 | `publicationService.ts:38-39` tem a ordem certa; falta V-07g: B-6 |
| Não muda: Regressão válida quando só a base avança | 🟡 | Sem V-07a: B-6 |
| Não muda: conflito não conta como rodada | 🟡 | Sem V-05t: B-6 |
| Não muda: retomada em outra máquina | ✅ | V-01g |
| V-12 e §24 (e2e verdes) | ❌ | B-7; `publication` e `automation` em "O que depende de você" |
| Fora de escopo (§4) | ✅ | Nada a mais encontrado; sem dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ | M-5 |
| Até 3 parâmetros (`code-standards.md`, "Parameters") | ❌ | M-5 |
| Sem comentários (`code-standards.md`, "Comments") | ❌ | M-5, um caso |
| Teste sobre efeito observável, dublê conforme o risco (`software-testing`) | ❌ | B-6 |
| Locators acessíveis e testes independentes (`e2e-testing.md`) | ✅ | `apps/web/e2e/base-conflicts.spec.ts` |
| Sem dado sensível no código | ✅ | O único texto parecido com segredo é um token falso de teste |
| `testTimeout` e workers intactos (`AGENTS.md`) | ✅ | Sem mudança de configuração |

## Achados

### B-1 (Bloqueante) — Restaurar não devolve o estado anterior à integração · task_01 · 01.4, task_05 · 05.3 e 05.4
- **Onde:**
  - `packages/api/src/infra/worktrees/gitIntegrationRefs.ts:14-19` — `read-tree --reset -u` seguido de `reset --mixed HEAD`
  - `packages/api/src/infra/worktrees/gitBaseIntegrator.ts:46-50`
  - `packages/api/src/application/services/worktrees/workBaseResolution.ts:31-38` — ignora `restored === false`
  - `packages/api/src/application/services/worktrees/workBaseService.ts:54-61` — grava "interrompida e restaurada" sem conferir
- **Contra:** REQ-010, BR-03, B-06, NFR-03
- **Problema:** só os arquivos conhecidos pelo índice voltam. Reproduzido com git real:
  - arquivo novo criado pela sessão continua na pasta;
  - commit criado pela sessão continua em `HEAD`, e `restore` devolve `true`;
  - se a sessão troca de branch, a pasta fica na outra branch, e "Tentar de novo" é recusado sempre ("A branch ou a pasta do trabalho não pode ser conferida.");
  - se o serviço cai depois de `complete` mover a branch e antes de gravar `resolved`, a restauração põe a árvore antiga sobre a base nova. As mudanças pendentes passam a **desfazer o que a base trouxe**, a nova conferência responde `current`, e a rodada e o PR seguem assim.
- **Correção esperada:** depois de `restore`, a branch do trabalho está selecionada e aponta para o commit guardado em `antes`, com a mesma árvore pendente e sem arquivos criados na sessão, que ficam só em `tentativa`. Arquivos ignorados não são tocados. Uma queda depois de a branch ser movida é reconhecida: conclui ou restaura por inteiro. Se a restauração falha, o registro e a tela dizem isso.
- **Teste de regressão:** git real em `T/base-integrator-restore.test.ts`, um caso para cada situação acima, e um caso no serviço em que `restore` devolve `false`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-restore.test.ts test/regression-integration-recovery.test.ts` → passa com os casos novos

### B-2 (Bloqueante) — A integração sem conflito altera a pasta sem cópia de segurança · task_01 · 01.3
- **Onde:**
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:8-18` — `applyTree` não recebe `id` nem guarda `antes`
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:47-50` — três saídas de erro depois de começar a escrever
  - `packages/api/src/infra/worktrees/gitBaseIntegrator.ts:39`
  - `packages/api/src/infra/worktrees/gitBaseIntegrator.ts:78` — falha ao aplicar conflito devolve `refused` sem restaurar
  - `packages/api/src/application/services/worktrees/workBaseIntegrationRun.ts:41-44` — grava `failed` sem restaurar
- **Contra:** §16 (passo 1: guarda `antes`), B-06, NFR-03, REQ-010
- **Problema:** com uma pasta sem permissão de escrita, `begin` devolveu "Não foi possível aplicar a árvore integrada.", o `README.md` já estava alterado, não havia referência `antes`, e `restore` devolveu `false`. O trabalho sem commit fica pela metade e sem volta. Uma queda do serviço no meio tem o mesmo efeito.
- **Correção esperada:** toda escrita na pasta é precedida pela referência `antes`. Qualquer falha depois disso, com ou sem conflito, devolve a pasta e a branch ao estado anterior antes de responder `refused`.
- **Teste de regressão:** git real em `T/base-integrator-begin.test.ts`: falha de escrita no meio, sem conflito e com conflito → conteúdo, `HEAD` e `git status` iguais aos de antes.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-begin.test.ts` → passa com os casos novos

### B-3 (Bloqueante) — Arquivo com marcas de conflito é aceito como resolvido · task_01 · 01.2 e 01.5
- **Onde:**
  - `packages/api/src/infra/worktrees/gitMergeCalculation.ts:6` — `merge-tree --name-only` sem `-z`
  - `packages/api/src/infra/worktrees/gitMergeCalculation.ts:13-16` — separa por linha e descarta nomes só com números
  - `packages/api/src/infra/worktrees/gitResolutionCheck.ts:41-47` — `git grep` sem `--untracked`, e erro do git conta como "sem marcas"
- **Contra:** REQ-009, BR-04, DEC-04
- **Problema:** reproduzido em dois casos:
  - caminho com acento, como `especificação.md`, volta entre aspas e com códigos octais. A busca não acha o arquivo e `complete` devolve `resolved` com as marcas dentro. O caminho ilegível também vai para o pedido, o relatório e a tela;
  - conflito em arquivo adicionado dos dois lados: depois de um `git reset` da sessão, ele deixa de ser rastreado, e as marcas passam.
- **Correção esperada:** caminhos chegam exatos, com acento, espaço ou só números. As marcas são procuradas no conteúdo real de cada arquivo da lista, rastreado ou não, e uma falha da busca invalida a resolução.
- **Teste de regressão:** git real em `T/base-integrator-check.test.ts` (caminho com acento e nome numérico) e `T/base-integrator-complete.test.ts` (marcas em caminho com acento e em arquivo não rastreado → `invalid` com o nome).
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-check.test.ts test/base-integrator-complete.test.ts` → passa com os casos novos

### B-4 (Bloqueante) — A migration 0079 quebra 3 testes existentes · task_02 · 02.1
- **Onde:**
  - `packages/api/test/task-publications-migration.test.ts:16-21`
  - `packages/api/test/terminal-tracking-migration.test.ts:17-61` — casos MIG-a e MIG-e
  - `packages/api/drizzle/0079_base_integrations.sql` — chaves para `task_publications` e `task_review_cycles`
- **Contra:** `AGENTS.md`, "Verificação" (testes que cobrem os arquivos alterados); `software-testing`
- **Problema:** esses testes desfazem as migrations 0059 e 0053 sem desfazer antes a 0079. O Postgres recusa: "não é possível remover tabela task_publications, porque outros objetos dependem dele". A falha se repete sempre, inclusive com o arquivo sozinho, e apareceria na Regressão.
- **Correção esperada:** os testes desfazem a 0079 antes das migrations de que ela depende e a reaplicam no fim, como já fazem com a 0078. As chaves da migration ficam como estão.
- **Teste de regressão:** os próprios 3 casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-publications-migration.test.ts test/terminal-tracking-migration.test.ts` → passa

### B-5 (Bloqueante) — As cópias de segurança nunca são apagadas · task_06 · 06.3
- **Onde:**
  - `packages/api/src/infra/worktrees/gitBaseIntegrator.ts:56` — `discard` não é chamado em produção
  - `packages/api/src/infra/database/dao/worktrees/drizzleBaseIntegrationDao.ts:49` — `idsForTask` também não
  - `packages/api/src/application/services/publication/publicationFinisher.ts:25-26` — PR aberto não apaga
  - `packages/api/src/application/services/worktrees/worktreeRemovalService.ts:31-40` — remoção da worktree também não
- **Contra:** §14 ("são apagadas quando o PR abre ou a worktree é removida"), BR-03, §18, V-10j
- **Problema:** `refs/flow-dev/integracao/*` se acumula no clone e pode guardar arquivos novos ainda não revisados. A mini-tarefa 06.3 está marcada "sem desvios".
- **Correção esperada:** PR aberto e worktree removida apagam as referências de todas as integrações do trabalho. Uma falha nessa limpeza é registrada e não muda o resultado da publicação nem da remoção.
- **Teste de regressão:** V-10j com git real, nos dois momentos, incluindo a falha da limpeza.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-opened-check.test.ts test/worktree-remove.test.ts` → passa com os casos novos

### B-6 (Bloqueante) — Casos atribuídos sem teste ou com a regra trocada por dublê · task_05, task_06, task_07
- **Onde:**
  - `packages/api/test/regression-base-integration.test.ts:74` — V-05d repete V-05a: nenhuma rodada falha e nenhuma nova tentativa acontece
  - `packages/api/test/regression-base-integration.test.ts:62` — V-05c chama o serviço direto, sem correção nem rodada 2
  - `packages/api/test/regression-integration-flow.test.ts:45` — V-05h restaura à mão, sem marcas restantes, arquivo novo nem removido
  - `packages/api/test/regression-integration-steps.test.ts:27` — V-05i com `integrate` fixo
  - `packages/api/test/regression-integration-steps.test.ts:38` — V-05u com `integrate` fixo
  - `packages/api/test/regression-integration-failure.test.ts:5` — integrador e DAO falsos
  - `packages/api/test/regression-integration-recovery.test.ts:5` — V-05n com integrador e DAO falsos
  - `packages/api/test/regression-integration-turn.test.ts:12` — só dublês
  - `packages/api/test/regression-integration-view.test.ts:12` — usa `conflict`, não `resolving` (V-05v)
  - `packages/api/test/publication-base-check.test.ts:8` — `baseCheck` fixo (V-07b)
  - `packages/api/test/publication-base-check.test.ts:15` — `baseCheck` fixo (V-07d)
  - `packages/api/test/publication-base-check.test.ts:21` — `baseCheck` fixo (V-07a)
  - `packages/api/test/publication-opened-check.test.ts:5` — sem Postgres nem git (V-10g, V-10h, V-10i)
  - `packages/api/test/pull-request-conflicts.test.ts:5` — BR-06 vem pronta no dublê (V-09b)
  - `packages/api/test/automation-base-conflict.test.ts:10` — só confere que não pausa (V-08h)
  - `docs/specs/conflitos-antes-da-publicacao/task_05.md:126-145`
  - `docs/specs/conflitos-antes-da-publicacao/task_06.md:122-143`
  - `docs/specs/conflitos-antes-da-publicacao/task_07.md:89-96`
- **Contra:** spec §22 e §23 (V-05, V-07 a V-10); `software-testing` ("um repositório mockado não demonstra uma query")
- **Problema:** as três tarefas estão `completed` com todos os "Testes atribuídos" desmarcados. Sem nenhum teste: V-05g, V-05l, V-05m, V-05o, V-05p, V-05q, V-05s, V-05t, V-05x, V-05y, V-07c, V-07e, V-07f, V-07g, V-07h, V-08c, V-08d, V-08e, V-08f, V-09d, V-09f, V-09i e V-10j. Os da lista acima existem, mas passariam com a regra quebrada. Foi assim que B-1, B-5, I-5 e I-6 escaparam.
- **Correção esperada:** cada caso da lista existe na fronteira que a tarefa pede (worker, Postgres e git reais; agente e API do GitHub dublês) e falha se a regra for removida. Os testes que só repetem dublês são substituídos.
- **Teste de regressão:** os próprios casos, com o ID no título.
- **Conferência:** os testes ficam em arquivos com os prefixos abaixo, porque outras specs usam os mesmos IDs. `for i in 05c 05d 05g 05h 05i 05l 05m 05n 05o 05p 05q 05s 05t 05u 05v 05x 05y 07a 07b 07c 07d 07e 07f 07g 07h 08c 08d 08e 08f 08h 09a 09b 09d 09f 09i 10g 10h 10i 10j; do cat packages/api/test/{regression-integration,regression-base,publication-base,publication-opened,pull-request,automation-base}*.test.ts packages/api/src/application/services/automation/automationBaseConflict.test.ts | grep -q "V-$i" || echo "falta V-$i"; done` → nenhuma saída, e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration test/regression-base test/publication-base test/publication-opened test/pull-request test/automation-base` → passa

### B-7 (Bloqueante) — A jornada V-12 falha por corrida no próprio teste · task_09 · 09.2 e 09.3
- **Onde:**
  - `apps/web/e2e/fixtures/baseConflictSteps.ts:26-33` — `expectResolvedRound` confere a aba Regressão uma vez e clica em seguida
- **Contra:** §24, V-12, `e2e-testing.md` (testes confiáveis e independentes)
- **Problema:** falhou no lote e sozinho. No segundo caso, "Base … integrada com conflitos resolvidos" apareceu e o clique em "1 arquivo em conflito" esperou até estourar 90 s. A captura mostra a aba Tarefas selecionada: ao encerrar a sessão, a tela volta para a aba do fluxo, comportamento anterior a este trabalho. O auxiliar `publish`, no mesmo arquivo, já contorna isso, e este não. A publicação da segunda rodada ficou sem prova nesta revisão.
- **Correção esperada:** o passo volta à aba Regressão e repete a conferência até ela se manter, sem espera fixa nem aumento de tempo.
- **Teste de regressão:** o próprio V-12.
- **Conferência:** `pnpm --dir apps/web exec playwright test e2e/base-conflicts.spec.ts --repeat-each=3 --workers=1` → 3 passaram

### I-1 (Importante) — Mudança pendente vira commit quando o conflito não está nos commits · task_01 · 01.5
- **Onde:**
  - `packages/api/src/infra/worktrees/gitResolutionCheck.ts:27-28` — com commits próprios, o commit de merge leva sempre a árvore inteira
- **Contra:** BR-02, DEC-03
- **Problema:** com um commit próprio que não conflita e um conflito só na mudança pendente do `README.md`, tudo o que estava sem commit entrou em "Integrate resolved base conflict", e `git status` ficou vazio. A BR-02 só permite isso quando o conflito está nos próprios commits. A sessão de publicação perde a chance de dividir essas mudanças em commits.
- **Correção esperada:** se os commits próprios se integram à base sem conflito, o merge contém só essa integração, e a resolução e as demais mudanças continuam pendentes. V-04i continua valendo quando o conflito está nos commits.
- **Teste de regressão:** git real: commit próprio sem conflito, conflito em mudança pendente e outro arquivo pendente → merge sem o conteúdo pendente, e os dois arquivos pendentes.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-complete.test.ts` → passa com o caso novo

### I-2 (Importante) — Worktree nasce atrasada quando o clone não está na branch padrão · task_03 · 03.1
- **Onde:**
  - `packages/api/src/infra/worktrees/gitWorktreeStartPoint.ts:15` — usa `defaultBase`, que cai em `origin/HEAD`
  - `packages/api/test/worktree-base-start.test.ts` — configura a base na mão e esconde o caso
- **Contra:** REQ-001, REQ-003, US-01
- **Problema:** com o clone em `development`, 1 commit atrás de `origin/development`, e `origin/HEAD` em `main`, a comparação é feita com `main`. O resultado foi `local`/`ahead`, a worktree nasceu do commit antigo e nenhum aviso apareceu. A branch de origem que o Flow Dev grava é `development`, então o ponto de partida e a base do trabalho também divergem.
- **Correção esperada:** o ponto de partida compara com a mesma branch gravada como origem da worktree. Sem ela no GitHub, valem REQ-002 e REQ-003.
- **Teste de regressão:** V-01a com o clone em uma branch diferente da padrão, sem configurar a base na mão.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-base-start.test.ts` → passa com o caso novo

### I-3 (Importante) — O pedido à IA não ensina o formato que o servidor exige · task_04 · 04.2
- **Onde:**
  - `packages/api/src/application/services/review/cycleProfiles/regressionIntegrationPrompt.ts:19` — "informe o caminho do relatório"
  - `packages/api/src/application/services/review/regressionStageLoader.ts:66-69` — só aceita uma linha que começa com `relatorio:`
  - `packages/api/src/application/services/review/cycleProfiles/regressionIntegrationPrompt.test.ts:11` — não confere o formato
- **Contra:** §15 (documento de etapa, papel `integrate`)
- **Problema:** o pedido não mostra a linha `relatorio:`, nem que `etapa: bloqueada` com `motivo:` existe para impedimento técnico. Um modelo que escreva o caminho de outra forma tem uma resolução correta descartada com "O relatório da integração não foi capturado.". O agente roteirizado dos testes já conhece o formato e esconde isso.
- **Correção esperada:** o pedido traz as linhas exatas de `integrada` com `relatorio:` e de `bloqueada` com `motivo:`, e o título `## Conflitos` do relatório.
- **Teste de regressão:** o pedido contém as linhas literais, e um `etapa.md` montado a partir delas é aceito pelo leitor real.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionIntegrationPrompt.test.ts` → passa com o caso novo

### I-4 (Importante) — Conferir arquivos ignorados leva 20 s neste repositório · task_01 · 01.3
- **Onde:**
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:30-40` — um processo `git check-ignore` por arquivo da base
- **Contra:** NFR-01, B-02
- **Problema:** medido aqui: 20.579 ms para 5.215 arquivos, em toda integração. Isso acontece depois de conferir que a pasta não mudou e antes de escrever nela, então uma edição nesses 20 s é sobrescrita sem ser percebida.
- **Correção esperada:** a conferência usa um número fixo de comandos git e cabe no limite de 2 s. A verificação de que a pasta não mudou é a última coisa antes da escrita.
- **Teste de regressão:** arquivo ignorado em colisão num repositório com milhares de arquivos → recusado dentro do limite; V-02f passa a medir também a aplicação.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-begin.test.ts test/base-integrator-check.test.ts` → passa com o caso novo

### I-5 (Importante) — Automação trata aviso de trabalho sem worktree como conflito que bloqueia · task_07 · 07.2
- **Onde:**
  - `packages/api/src/infra/database/dao/automation/drizzleAutomationSituationDao.ts:50` — não considera o modo do trabalho e lê o último conflito, não a última conferência
  - `packages/api/src/application/services/automation/automationProgress.ts:29-32`
- **Contra:** REQ-018, REQ-020
- **Problema:** sem worktree, o conflito é só aviso. Se a publicação falha por outro motivo depois desse aviso, a automação repete a Regressão em vez de tentar publicar de novo, e pode pausar citando um conflito que não bloqueia. Com worktree, um conflito já superado por uma conferência mais nova ainda conta. Achado por leitura do código.
- **Correção esperada:** só conta o conflito da conferência de publicação mais recente de um trabalho com worktree.
- **Teste de regressão:** Postgres: conflito sem worktree → sem conflito na situação; conflito seguido de conferência `current` → sem conflito.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-situation.test.ts test/automation-base-conflict.test.ts` → passa com os casos novos

### I-6 (Importante) — Comparação com outros PRs não funciona com remoto de outro nome · task_06 · 06.4
- **Onde:**
  - `packages/api/src/infra/worktrees/gitPullRequestMerge.ts:15` — `"origin"` fixo
  - `packages/api/src/infra/worktrees/gitPullRequestMerge.ts:11` — busca a base de novo para cada PR
  - `packages/api/src/application/services/worktrees/pullRequestConflicts.ts:23-26` — a falha de um PR descarta todos
  - `packages/api/src/application/services/worktrees/pullRequestConflicts.ts:31-36` — no limite de 10 s, as buscas continuam
- **Contra:** REQ-019, REQ-021, NFR-02
- **Problema:** com o remoto chamado `upstream`, reproduzido, a busca falha com "Pull request head unavailable" e nenhum PR é comparado, embora a busca da base ache o remoto pelo repositório. Com 20 PRs, são até 40 buscas simultâneas no mesmo clone, que seguem depois do limite.
- **Correção esperada:** usa o mesmo remoto da base, busca a base uma vez e os PRs em uma chamada, encerra o trabalho no limite e apaga as referências temporárias.
- **Teste de regressão:** V-09b e V-09i com git real e remoto de outro nome; V-09d com relógio controlado.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/pull-request-conflicts.test.ts` → passa com os casos novos

### I-7 (Importante) — Base inválida ao publicar mostra o erro errado · task_06 · 06.1
- **Onde:**
  - `packages/api/src/application/services/publication/publicationService.ts:39-43` — a conferência roda antes de `requireValidBase`
- **Contra:** REQ-016 e a ordem definida na task_06 · 06.1; comportamento atual da publicação
- **Problema:** com worktree, um nome de branch inválido passava pela validação do campo e devolvia `publication_base_invalid` com a mensagem no campo. Agora a busca falha antes, e a operadora lê "Não foi possível conferir a base. Tente de novo.", que nunca vai funcionar. Achado por leitura do código.
- **Correção esperada:** a validação do nome vem antes da conferência no GitHub.
- **Teste de regressão:** trabalho com worktree e base inválida → `publication_base_invalid` no campo, sem buscar nem gravar registro.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-base-check.test.ts test/publication-start.test.ts` → passa com o caso novo

### I-8 (Importante) — Conflito após correção abre outra sessão em vez de usar a existente · task_05 · 05.1
- **Onde:**
  - `packages/api/src/application/services/review/regressionIntegrationStep.ts:17` — `executeSessionId: null` sempre
  - `packages/api/test/regression-integration-steps.test.ts:38` — o teste confirma o comportamento divergente
- **Contra:** V-05u da task_05 ("a sessão de correção existente recebe o pedido")
- **Problema:** a IA que acabou de corrigir perde o contexto, e a sessão anterior fica aberta até o ciclo terminar.
- **Correção esperada:** com sessão de correção utilizável, o pedido vai para ela. Uma nova só abre se ela terminou, falhou ao abrir ou a conta mudou.
- **Teste de regressão:** V-05u com worker, Postgres e git, nos dois casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-steps.test.ts` → passa com os casos novos

### M-1 (Menor) — Commit de merge ignora a identidade do repositório · task_01 · 01.3 e 01.5
- **Onde:**
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:55`
  - `packages/api/src/infra/worktrees/gitResolutionCheck.ts:37`
- **Contra:** task_01 (usa a identidade do repositório; a fixa só na falta dela)
- **Problema:** o autor é sempre `Flow Dev <flow-dev@localhost>`, inclusive com identidade configurada, e esse commit vai para o PR.
- **Correção esperada:** usa a identidade configurada; sem ela, a fixa.
- **Teste de regressão:** git real, com e sem identidade.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-begin.test.ts test/base-integrator-complete.test.ts` → passa com os casos novos

### M-2 (Menor) — Registro e eventos incompletos · task_02 · 02.2 e 02.3, task_03 · 03.2, task_05 · 05.2
- **Onde:**
  - `packages/api/src/application/services/worktrees/workBaseResolution.ts:27` — conclusão sem evento
  - `packages/api/src/application/services/worktrees/workBaseResolution.ts:36` — falha sem evento
  - `packages/api/src/application/services/worktrees/workBaseRecorder.ts:24-28` — a duração mede só a gravação
  - `packages/api/src/application/services/worktrees/workBaseRecorder.ts:14` — `backupRef` e `mergedTree` sempre nulos
  - `packages/api/src/application/services/worktrees/sessionFolderService.ts:52-56` — registro `start` sem `finishedAt`
- **Contra:** §14, §19, REQ-022
- **Problema:** `base_integration_finished` não sai justamente quando houve conflito, e `base_check` informa poucos milissegundos para uma busca de segundos.
- **Correção esperada:** todo término gera o evento; a duração cobre a conferência; os campos do §14 são preenchidos; o registro `start` nasce encerrado.
- **Teste de regressão:** evento emitido em `resolved` e `failed`; duração com relógio controlado; campos lidos do banco.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-flow.test.ts test/worktree-base-start-view.test.ts` → passa com os casos novos

### M-3 (Menor) — Transições de `integrate` que nunca acontecem · task_04 · 04.1
- **Onde:**
  - `packages/api/src/application/services/review/cycleProfiles/regressionRules.ts:38`
  - `packages/api/src/application/services/review/cycleProfiles/regressionRules.ts:39`
- **Contra:** DEC-01 e §14 (o estado é `executing`)
- **Problema:** as regras aceitam `integrate` em `reviewing`, e o passo real (`regressionIntegrationTurn.ts:23-25`) não as usa. Quem lê acredita em um estado que não existe.
- **Correção esperada:** as transições usam `executing`, e o passo da integração passa por elas.
- **Teste de regressão:** `executing`/`integrate` com `integrada` → `reviewing`/`regression` na mesma rodada; `reviewing`/`integrate` → erro.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionRules.test.ts` → passa com os casos novos

### M-4 (Menor) — A rodada não diz que os outros PRs não foram conferidos · task_08 · 08.4
- **Onde:**
  - `apps/web/src/features/issues/assigned-work/components/BaseIntegrationSummary.tsx:46`
- **Contra:** REQ-021
- **Problema:** com `pullRequests` nulo, a rodada fica em silêncio; a publicação mostra o texto.
- **Correção esperada:** quando a comparação foi tentada e falhou, a rodada mostra o mesmo texto da publicação.
- **Teste de regressão:** resumo com `pullRequests` nulo → texto visível.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/BaseIntegrationSummary.test.tsx` → passa com o caso novo

### M-5 (Menor) — Tamanho, parâmetros e comentário fora do padrão · task_01, task_03, task_04, task_05, task_08, task_09
- **Onde:**
  - `packages/api/src/application/services/review/reviewStepOpen.ts` — 101 linhas; a task_04 pedia para não aumentar
  - `packages/api/src/application/services/review/reviewStepOpen.ts:22` — tipo importado dentro da linha
  - `packages/api/test/worktree-base-start.test.ts` — 113 linhas
  - `packages/api/test/base-integrator-begin.test.ts` — 108 linhas
  - `packages/api/test/base-integrator-complete.test.ts` — 105 linhas
  - `packages/api/test/review-cycles-migration.test.ts` — 104 linhas; eram 102
  - `packages/api/src/infra/worktrees/gitBaseIntegrator.ts:70` — 6 parâmetros
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:42` — 4 parâmetros
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:54` — 4 parâmetros
  - `packages/api/src/infra/worktrees/gitTreeApplication.ts:20-23` — `import()` dinâmico sem motivo
  - `packages/api/src/infra/worktrees/gitResolutionCheck.ts:36` — 4 parâmetros
  - `packages/api/src/infra/worktrees/gitResolutionCheck.ts:49` — 4 parâmetros
  - `packages/api/src/infra/worktrees/gitIntegrationRefs.ts:9` — 4 parâmetros
  - `packages/api/src/application/services/review/regressionIntegrationStep.ts:10` — 4 parâmetros
  - `packages/api/src/application/services/review/regressionIntegrationStep.ts:15` — 4 parâmetros
  - `apps/web/e2e/fixtures/baseConflictSteps.ts:35` — comentário
- **Contra:** `code-standards.md`, "Comments", "File Size" e "Parameters"
- **Problema:** passa dos limites que o projeto e as próprias tarefas repetem.
- **Correção esperada:** arquivos `.ts` com até 100 linhas, até 3 parâmetros ou um objeto, e sem o comentário, com o motivo expresso no nome da função.
- **Teste de regressão:** não se aplica.
- **Conferência:** `wc -l packages/api/src/application/services/review/reviewStepOpen.ts packages/api/test/worktree-base-start.test.ts packages/api/test/base-integrator-*.test.ts packages/api/test/review-cycles-migration.test.ts` → nenhum acima de 100; `grep -n "^ *//" apps/web/e2e/fixtures/baseConflictSteps.ts` → nenhuma saída; `pnpm --dir packages/api typecheck` → exit 0

### M-6 (Menor) — Caminho do relatório da integração não é conferido · task_04 · 04.1
- **Onde:**
  - `packages/api/src/application/services/review/cycleProfiles/regressionStageValidation.ts:41` — aceita qualquer `relatorio:`
  - `packages/api/src/application/services/review/regressionStageLoader.ts:22-34`
- **Contra:** §15 (`{pasta}/regressao/integracao-<id>.md`)
- **Problema:** um relatório de tentativa anterior ou de outra pasta é lido como se fosse o atual. O roteiro do e2e já usa outro nome (`integracao-e2e-N.md`).
- **Correção esperada:** só vale o relatório da integração atual, atualizado durante o passo.
- **Teste de regressão:** outro caminho → recusado com motivo; arquivo antigo → recusado.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-turn.test.ts` → passa com os casos novos

## O que depende de você

- **Decisão:** confirmar as premissas PR-01 a PR-05 (§11), que seguem sem resposta: quem corrige a Regressão resolve o conflito; base local divergente parte do commit local; 20 PRs mais recentes; área de preparação volta como pendente; falha da integração não aceita "seguir assim mesmo". Opções: confirmar todas ou mudar alguma. Recomendação: confirmar, porque o código já as segue.
- **Decisão:** comparar com outros PRs também em trabalho sem worktree? REQ-019 diz "o trabalho"; hoje a comparação só existe com worktree, e a publicação dos demais mostra "não foram conferidos". Opções: comparar também, ou não comparar e esconder esse texto. Recomendação: não comparar e esconder, porque nesse modo a pasta é a do clone e pode ter mudanças alheias ao trabalho.
- **Decisão:** os e2e `publication` (V-12) e `automation` (V-14) falharam no lote e sozinhos, e nada na mudança explica a falha. No servidor, os dois fluxos terminaram: `publication_finished` com `opened` em 5,8 s, e `automation.completed` com `pr_opened` em 19,4 s. A tela é que não mostrou a tempo: o terminal seguia em "Verificando estado da sessão…" após 10 s, e o aviso ainda dizia "em andamento · Publicação" após 15 s. Opções: rodar os dois de novo com a máquina livre, ou abrir uma correção própria para a demora da tela. Recomendação: rodar de novo depois das correções; se repetir, abrir a correção própria.
- **Verificação manual:** com um modelo real, ver se a resolução preserva os dois lados e se ele pergunta na hora certa (§22). Vale fazer depois das correções.

## Falhas preexistentes

Nenhuma confirmada. `automation-session-stop-journey.test.ts` (V-05g) estourou o tempo com 113 arquivos em paralelo e passou sozinho: instável sob carga.

## Divergências entre o relatório do implementador e a evidência

- Tarefas 05, 06 e 07 `completed` → os 50 "Testes atribuídos" delas estão desmarcados, e a maioria não existe ou usa dublê (B-6).
- 06.3 "sem desvios" → nada apaga as cópias de segurança (B-5).
- 05.4 "sem desvio" → o único teste usa integrador e banco falsos; a retomada real pode desfazer a base (B-1).
- 06.4 "comparação de conflitos PR/base/trabalho" → o resultado da comparação vem pronto no dublê (I-6, B-6).
- 01.4 e 01.5 comprovadas → os testes cobrem o caminho simples; a restauração e a conferência falham nos casos de B-1 e B-3.
- 09.3 "`base-conflicts` (V-12) 1 passou", `publication` e `automation` 1 passou → os três falharam aqui, no lote e sozinhos (B-7 e "O que depende de você").
- 02.1 concluída → a migration quebra 3 testes existentes, sem registro (B-4).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, B-2, B-3, I-1, I-4, M-1 | task_01, task_05 | — |
| 2 | backend | high | B-5, I-2, I-3, I-5, I-6, I-7, I-8, M-2, M-3, M-6 | task_02 a task_07 | 1 |
| 3 | test | medium | B-4 | task_02 | — |
| 4 | test | high | B-6, B-7 | task_05, task_06, task_07, task_09 | 1, 2 |
| 5 | refactor | low | M-4, M-5 | task_01, 03, 04, 05, 08, 09 | 1, 2, 3, 4 |

**Podem rodar em paralelo:** 1 e 3 (arquivos disjuntos).

### Lote 1 — Integrador da base seguro · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/conflitos-antes-da-publicacao/reviews/review-001.md` (B-1, B-2, B-3, I-1, I-4, M-1), a spec (§7, §14 a §17) e as regras do projeto. Escreva primeiro o teste com git real que reproduz cada problema.
> 1. **B-2** (task_01 · 01.3) — `packages/api/src/infra/worktrees/gitTreeApplication.ts`, `gitBaseIntegrator.ts`, `packages/api/src/application/services/worktrees/workBaseIntegrationRun.ts`: guardar `antes` antes de qualquer escrita e desfazer toda falha posterior (§16, NFR-03). Teste: falha no meio, com e sem conflito. Conferência: `test/base-integrator-begin.test.ts` passa.
> 2. **B-1** (task_01 · 01.4; task_05 · 05.3, 05.4) — `gitIntegrationRefs.ts`, `gitBaseIntegrator.ts`, `workBaseResolution.ts`, `workBaseService.ts`: `restore` devolve branch, commit, arquivos pendentes e ausência dos arquivos da sessão, sem tocar em ignorados; a queda depois de mover a branch é tratada; falha ao restaurar aparece no registro (REQ-010, BR-03). Teste: arquivo novo, commit da sessão, troca de branch, queda após `complete`, `restore` falso. Conferência: `test/base-integrator-restore.test.ts` e `test/regression-integration-recovery.test.ts` passam.
> 3. **B-3** (task_01 · 01.2, 01.5) — `gitMergeCalculation.ts`, `gitResolutionCheck.ts`: caminhos exatos e marcas procuradas em todo arquivo da lista, rastreado ou não (BR-04). Teste: caminho com acento, nome numérico, arquivo não rastreado. Conferência: `test/base-integrator-check.test.ts` e `test/base-integrator-complete.test.ts` passam.
> 4. **I-1** (task_01 · 01.5) — `gitResolutionCheck.ts`: mudança pendente só entra no merge quando o conflito está nos commits próprios (BR-02). Conferência: `test/base-integrator-complete.test.ts` passa com o caso novo.
> 5. **I-4** (task_01 · 01.3) — `gitTreeApplication.ts`: conferir ignorados com número fixo de comandos, até 2 s, e conferir a pasta por último antes de escrever (NFR-01, B-02). Conferência: `test/base-integrator-begin.test.ts` passa com o caso novo.
> 6. **M-1** (task_01) — `gitTreeApplication.ts`, `gitResolutionCheck.ts`: identidade do repositório, com a fixa só na falta dela. Conferência: os testes do integrador passam com e sem identidade.
>
> Restrições: git sem shell e sem `git stash`; nunca alterar o clone da operadora; sem comentários; `.ts` com até 100 linhas; até 3 parâmetros; sem dependência nova; não definir `TEST_DATABASE_URL`; sem commit, push ou PR.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-begin.test.ts test/base-integrator-check.test.ts test/base-integrator-complete.test.ts test/base-integrator-restore.test.ts test/regression-integration-recovery.test.ts test/regression-integration-flow.test.ts test/regression-base-integration.test.ts`. Não marque como concluído sem essa saída.

### Lote 2 — Início, pedido, publicação e automação · backend · high

> Depois do lote 1. Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/conflitos-antes-da-publicacao/reviews/review-001.md` (B-5, I-2, I-3, I-5 a I-8, M-2, M-3, M-6) e as regras do projeto.
> 1. **B-5** (task_06 · 06.3) — `publicationFinisher.ts`, `worktreeRemovalService.ts` e a composição deles: apagar as referências do trabalho quando o PR abre ou a worktree é removida; falha só é registrada (§14, V-10j). Conferência: `test/publication-opened-check.test.ts` e `test/worktree-remove.test.ts` passam com os casos novos.
> 2. **I-2** (task_03 · 03.1) — `gitWorktreeStartPoint.ts`: comparar com a branch gravada como origem (REQ-001). Conferência: `test/worktree-base-start.test.ts` passa com o clone fora da branch padrão.
> 3. **I-3** (task_04 · 04.2) — `regressionIntegrationPrompt.ts`: linhas exatas de `etapa.md` e do relatório (§15). Conferência: `regressionIntegrationPrompt.test.ts` passa com o caso novo.
> 4. **M-6** (task_04 · 04.1) — `regressionStageValidation.ts`, `regressionStageLoader.ts`: só o relatório da integração atual vale. Ajuste o roteiro do e2e ao nome certo. Conferência: `test/regression-integration-turn.test.ts` passa.
> 5. **I-7** (task_06 · 06.1) — `publicationService.ts`: validar o nome da base antes de conferi-la. Conferência: `test/publication-base-check.test.ts` e `test/publication-start.test.ts` passam.
> 6. **I-6** (task_06 · 06.4) — `gitPullRequestMerge.ts`, `pullRequestConflicts.ts`: mesmo remoto da base, uma busca, parada no limite (REQ-019, NFR-02). Conferência: `test/pull-request-conflicts.test.ts` passa com git real.
> 7. **I-5** (task_07 · 07.2) — `drizzleAutomationSituationDao.ts`: só a conferência mais recente de trabalho com worktree (REQ-020). Conferência: `test/automation-situation.test.ts` passa.
> 8. **I-8** (task_05 · 05.1) — `regressionIntegrationStep.ts`: usar a sessão de correção existente quando ela serve (V-05u). Conferência: `test/regression-integration-steps.test.ts` passa.
> 9. **M-3** (task_04 · 04.1) — `regressionRules.ts`, `regressionIntegrationTurn.ts`: transições no estado `executing`. Conferência: `regressionRules.test.ts` passa.
> 10. **M-2** (task_02, 03, 05) — `workBaseResolution.ts`, `workBaseRecorder.ts`, `sessionFolderService.ts`: eventos, duração e campos do §14. Conferência: `test/regression-integration-flow.test.ts` e `test/worktree-base-start-view.test.ts` passam.
>
> Restrições: controller fino e regra no serviço (`layered-backend`); não aplicar a migration 0079 no banco do `.env.local`; sem comentários; `.ts` com até 100 linhas; até 3 parâmetros; sem dependência nova; sem commit, push ou PR.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`, `pnpm --dir packages/api exec vitest run src/application/services/review src/application/services/publication src/application/services/automation src/application/services/worktrees` e a integração dos arquivos citados acima. Não marque como concluído sem essa saída.

### Lote 3 — Testes de migrations antigas · test · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/conflitos-antes-da-publicacao/reviews/review-001.md` (B-4).
> 1. **B-4** (task_02 · 02.1) — `packages/api/test/task-publications-migration.test.ts`, `packages/api/test/terminal-tracking-migration.test.ts`: desfazer a 0079 antes das migrations de que ela depende e reaplicá-la no fim, como já é feito com a 0078. Não remova asserções nem mude `packages/api/drizzle/`.
>
> Restrições: não definir `TEST_DATABASE_URL`; não aumentar `testTimeout`; sem commit, push ou PR.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-publications-migration.test.ts test/terminal-tracking-migration.test.ts`. Não marque como concluído sem essa saída.

### Lote 4 — Casos de teste que faltam · test · high

> Depois dos lotes 1 e 2. Leia antes `docs/specs/conflitos-antes-da-publicacao/reviews/review-001.md` (B-6 e B-7), os "Testes atribuídos" de `task_05.md`, `task_06.md` e `task_07.md`, e a skill `software-testing`.
> 1. **B-6** (task_05) — V-05c, V-05d, V-05g a V-05i e V-05l a V-05y que faltam ou usam dublê: worker, Postgres e git reais, com agente roteirizado.
> 2. **B-6** (task_06) — V-07a a V-07h, V-09a, V-09b, V-09d, V-09f, V-09i e V-10g a V-10j: serviço, Postgres e git reais, com a API do GitHub dublê.
> 3. **B-6** (task_07) — V-08c a V-08f e V-08h: regras de decisão e worker, conforme a tarefa.
> 4. **B-7** (task_09 · 09.2) — `apps/web/e2e/fixtures/baseConflictSteps.ts`: `expectResolvedRound` volta à aba Regressão e repete a conferência até ela se manter. Conferência: a do achado, no fim do lote e sem mais nada rodando.
>
> Cada teste leva o ID no título e falha se a regra que ele protege for removida: confirme isso ao menos uma vez por grupo e desfaça o experimento. Se um caso revelar um defeito, corrija-o e registre. Marque os "Testes atribuídos" só depois de passarem.
> Restrições: nada de espera fixa; relógio e IDs controlados; `.ts` com até 100 linhas; sem commit, push ou PR.
> Ao terminar, rode e mostre a saída de: o comando de Conferência de B-6 (nenhuma saída), `pnpm --dir packages/api typecheck` a integração dos arquivos criados ou alterados e, por último, a Conferência de B-7 depois de `pnpm --dir apps/web e2e:prepare`. Não marque como concluído sem essa saída.

### Lote 5 — Aviso na rodada e limpeza · refactor · low

> Depois dos lotes 1 a 4. Leia antes `docs/specs/conflitos-antes-da-publicacao/reviews/review-001.md` (M-4, M-5).
> 1. **M-4** (task_08 · 08.4) — `apps/web/src/features/issues/assigned-work/components/BaseIntegrationSummary.tsx`: dizer que os outros PRs não foram conferidos quando a comparação falhou (REQ-021). Conferência: `BaseIntegrationSummary.test.tsx` passa com o caso novo.
> 2. **M-5** — os locais listados no achado: tamanho, parâmetros, `import()` dinâmico e comentário, sem mudar comportamento.
>
> Restrições: regras de `code-standards.md`; não reduzir asserções ao dividir testes; sem commit, push ou PR.
> Ao terminar, rode e mostre a saída de: as Conferências de M-4 e M-5, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint` e `pnpm --dir packages/api typecheck`. Por último, sem mais nada rodando, `pnpm --dir apps/web e2e:prepare` e, em um só comando, os e2e `base-conflicts`, `regression-cycle`, `publication`, `automation` e `automation-direct`. Repita uma vez, sozinho, só o que falhar. Não marque como concluído sem essa saída.
