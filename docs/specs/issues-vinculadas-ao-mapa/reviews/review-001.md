---
title: "Revisão de conformidade 001: Issues vinculadas ao mapa"
type: backend
complexity: high
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: Issues vinculadas ao mapa

> **Data:** 2027-01-01 · **Escopo:** feature inteira (Issue #90, tarefas 01 a 09), em mudanças não commitadas · **Intervalo:** `ce33e10` + árvore de trabalho
> **Spec:** `docs/specs/issues-vinculadas-ao-mapa/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`

## Veredito: REPROVADO

Uma parte nova proposta pela IA não pode ser aceita: o servidor recusa o identificador que ela gera (REQ-007). Uma conexão escolhida no seletor é publicada com os UUIDs das pontas no lugar dos nomes (REQ-019). Um teste unitário alterado por este trabalho falha. Há ainda cinco desvios de comportamento e testes atribuídos que não existem.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 3 | 8 | 7 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso em `useConversationScroll.ts:10` | ✅ |
| `git diff --check` | exit 0 | ✅ |
| `vitest run` unitário da API (17 arquivos: `map-links`, `issue-author`, `draftRules`, `schemas/tasks`, controllers de tarefa e publicação, `deletionPurge`) | exit 1 · 98 passaram, **1 falhou** (`issueAuthorImages.test.ts:35`) | ❌ |
| `vitest run --config vitest.integration.config.ts` (27 arquivos: mapa, vínculos, aceite, migrations, publicação, rascunhos, exclusão) | exit 0 · 114 passaram | ✅ |
| `vitest run` da web (51 arquivos: `application-map/adjust` e `components`, `map-targets`, `issue-composer` e os testes de `assigned-work` ligados aos vínculos) | exit 0 · 267 passaram | ✅ |
| `e2e:prepare` e, em um comando, `map-linked-issues`, `application-map`, `application-map-adjust`, `application-map-navigation`, `task-workspace` e `work-workspace` | exit 0 · 15 passaram, 18 pulados, 0 falhas | ✅ |
| Sondagem das funções puras, com script fora do repositório | confirmou B-1, B-2, I-1, I-3 e M-7 | — |
| `scan_diff.py --worktree --max-lines 100` | 4 arquivos longos (M-4); 5 outras pistas, nenhuma confirmada | — |

As suítes completas de unidade e integração ficam para a Regressão, e o e2e completo, para a branch base. Nenhum dos dois foi executado. `packages/api` não tem script de lint.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, BR-04, BR-05 | ✅ | `mapTargetSchema.ts`, com `mapTargetSchema.test.ts` |
| REQ-002, REQ-004 | ✅ | seletor em `features/issues/map-targets`; testes de componente e V-14 no navegador |
| REQ-003 | 🟡 | adicionar e editar cobertos; tirar um alvo pelo `saveDraft` (V-03f) sem teste que confira os caminhos editados (I-7) |
| REQ-005 | 🟡 | índice e sugestões funcionam; saída acima dos limites derruba o rascunho (I-1) |
| REQ-006 | ✅ | `suggestedTargets.ts:37`; `issue-author-map.test.ts:47` confirma que o mapa não muda |
| REQ-007 | ❌ | proposta gerada pela IA é recusada na entrada do aceite (B-1) |
| REQ-008 | ✅ | transação única; `map-entity-acceptance.test.ts:27`, `:35`, `:42`. Texto do motivo em M-7 |
| REQ-009, BR-09 | ✅ | `map-entity-acceptance-router.test.ts:33` e `:42` |
| REQ-010 | 🟡 | apelido desconhecido é descartado (`suggestedTargets.test.ts:18`); excesso e intenção longa derrubam tudo (I-1) |
| REQ-011 | 🟡 | campo aplicável e descartável; refinamento altera a revisão base e pode acusar mudança que não houve (I-3) |
| REQ-012 | ✅ | `IssuePanel.test.tsx`; V-15 no navegador |
| REQ-013 | 🟡 | origem gravada e entregue; repetição do envio falha se o mapa avançar (I-4) |
| REQ-014, BR-03 | ✅ | `suggestedTargets.test.ts:42`; `issue-author-map.test.ts:35`; `map-origin-start.test.ts:17` |
| REQ-015 | ✅ | guarda na prévia, no `publish` e no worker; `map-target-publication.test.ts:5`, `map-target-worker.test.ts:10` e `:24` |
| REQ-016 | ✅ | `MapTargetNotice.test.tsx`; V-14 no navegador |
| REQ-017 | ✅ | `map-target-publication.test.ts:28`; `map-target-worker.test.ts:10` |
| REQ-018 | 🟡 | aviso coberto na web; publicação com mapa vazio sem teste no servidor (I-7) |
| REQ-019, B-09, B-10 | ❌ | entidades corretas; conexão do seletor sai com UUIDs (B-2) |
| REQ-020 | 🟡 | gravação em `recordCreated`; `map-links-publication.test.ts:12` e `:22`. Confirmação tardia sem teste (I-7) |
| REQ-021, REQ-024 | ✅ | `map-links-read.test.ts:17`. Ordem da lista em M-3 |
| REQ-022, BR-07, BR-08 | 🟡 | paginação coberta; ordem, etapas e vínculo só interno sem teste (I-7) |
| REQ-023 | ✅ | V-16 no navegador |
| REQ-025, permissões de §7 | 🟡 | `map-links-router.test.ts:14` e `:27`; isolamento com dados reais de outro projeto sem teste (I-7) |
| REQ-026 | 🟡 | `map-links-edit.test.ts:32` e `:41`; conta proposta sem decisão como alvo (I-5) |
| REQ-027 | ✅ | `map-links-edit.test.ts:51` |
| REQ-028 | ✅ | `WorkMapNotice.test.tsx`; V-16 no navegador |
| REQ-029 | ✅ | `deletionPurge.ts`; `issue-deletion-map-links.test.ts:8` |
| BR-01, DEC-05 | 🟡 | marcação coberta em `map-origin-start.test.ts:52`; publicação nesses casos sem teste (I-7) |
| BR-02 | 🟡 | correta na publicação; incorreta na regra do último vínculo (I-5) |
| BR-06 | 🔀 | refinamento regrava a revisão base (I-3) |
| NFR-01 | 🟡 | busca coberta na web; 1.000 vínculos em 300 ms sem teste (I-7) |
| NFR-02, NFR-04 | ✅ | `issue-author-map.test.ts:28`, `:59` a `:61` |
| NFR-03 | ✅ | testes de componente do seletor e da proposta |
| DEC-01, DEC-02, DEC-04, DEC-06 | ✅ | `mapTargets` no rascunho; vínculos em `recordCreated`; guarda fora de `validatePublicationDraft`; filtro no cliente |
| DEC-03 | 🟡 | DEC-13 registrada em `arquitetura.md:200`; aceite quebrado por B-1 |
| Não muda: rascunho antigo e texto | 🟡 | seção vazia não altera o corpo; V-04k ausente (I-7) |
| Não muda: issue sem vínculo, tela de Issues, mensagem do mapa, chat do mapa, canvas | ✅ | testes da web; 7 jornadas de `application-map*` e V-15 no navegador |
| §14 e §20, migration 0082 | ✅ | `task-map-links-migration.test.ts`; `when` maior que o da 0081. A 0083 está em M-1 |
| §19, recusas de publicação registradas | ❌ | nenhum registro com motivo e ID da tarefa (I-6) |
| Fora de escopo (§4) | ✅ | nada indevido; nenhuma dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ | M-4 |
| Funções até 30 linhas, sem comentários nem linhas em branco | ✅ | nenhuma violação nova encontrada |
| Até 3 parâmetros (`code-standards.md`, "Parameters") | ❌ | `mapLinkService.ts:10` tem 4 (M-5) |
| Camadas do backend (`layered-backend`) | ✅ | acesso nos controllers, regras nos serviços, SQL nos DAOs |
| Erros e contratos tRPC (`trpc-nextjs`) | ✅ | `taskErrorMapper.ts:45` |
| Estrutura do frontend (`nextjs-folder-structure`) | ✅ | rotas finas; código em `features/` |
| E2E independente e com locators acessíveis (`e2e-testing.md`) | ✅ | `map-linked-issues.spec.ts` |

## Achados

### task_03 — Issue Author

#### B-1 (Bloqueante) — A parte nova proposta pela IA não pode ser aceita
- **Onde:**
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:9` — `proposalId: z.string().min(1).max(100)`
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:49`
  - `packages/api/src/application/services/map-links/suggestedTargets.ts:38` e `:41` — devolvem a proposta com o ID da IA
  - `packages/api/src/schemas/tasks.ts:21` — `proposalId: taskIdSchema`, que é UUID (`:4`)
  - `packages/api/resources/agents/issue-author/rules.md:27` — exige `proposalId` e, na mesma seção, proíbe produzir UUIDs
- **Contra:** REQ-007, US-03, e §15, em que a saída da IA não tem `proposalId`
- **Problema:** a IA escolhe o identificador, e o aceite só aceita UUID. Na sondagem, `"p1"` passou no esquema da IA e foi recusado por `taskAcceptMapEntityInputSchema`. O botão de aceitar falha sempre que a IA segue as próprias instruções. IDs iguais também fazem uma das propostas sumir em `uniqueTargets`. Os testes não veem a falha porque semeiam um UUID.
- **Correção esperada:** o servidor gera o `proposalId` como UUID. A saída da IA e as regras do agente deixam de pedi-lo. No refinamento, uma proposta que continua igual mantém o ID já salvo, para não aparecer como mudança.
- **Teste de regressão:** em `issue-author-map.test.ts`, a saída bruta da IA passa por `parseIssueAuthorOutput` e pelo worker. O rascunho salvo é aceito pelo router `acceptMapEntity`, e a entidade fica Planejada. Um segundo caso prova que duas propostas geram IDs diferentes.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts test/map-entity-acceptance-router.test.ts` → passa com os casos novos.

#### B-3 (Bloqueante) — Teste unitário do prompt falha
- **Onde:**
  - `packages/api/src/infra/issue-author/issueAuthorImages.test.ts:35`
  - `packages/api/src/infra/issue-author/issueAuthorPrompt.ts:26` e `:27` — linhas `mapIndex` e `mapOrigin` novas
- **Contra:** §24 (testes passando) e V-02t, "mapa vazio → prompt sem índice"
- **Problema:** o arquivo foi alterado neste trabalho, mas o texto esperado não. O prompt traz `mapIndex: null` e `mapOrigin: null` quando não há mapa. A falha se repete sempre e barraria a Regressão.
- **Correção esperada:** sem mapa e sem origem, o prompt omite as duas linhas e volta a ser idêntico ao anterior. O teste passa sem mudar o texto esperado.
- **Teste de regressão:** o próprio V-06c de `issueAuthorImages.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/issue-author` → passa.

#### I-1 (Importante) — Saída acima dos limites derruba o rascunho inteiro
- **Onde:**
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:8` e `:9` — `intent` de 1 a 500
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:18` e `:19` — até 20 em cada lista
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:57` — `issueDraftSchema` limita a soma a 20
  - `packages/api/src/application/services/map-links/suggestedTargets.ts:34` — intenção em branco vira `""`
- **Contra:** REQ-010; §15, "Intenção longa é cortada em 500 caracteres, e o excedente de 20 alvos é descartado"; premissa da task_03 sobre intenção em branco; V-02n
- **Problema:** na sondagem, `parseIssueAuthorOutput` devolveu `null` com 25 alvos, com intenção de 600 caracteres, com intenção vazia e com 15 alvos mais 10 propostas. A geração falha em vez de aparar. O teste de V-02n chama a função pura e não passa pelo esquema.
- **Correção esperada:** a leitura da saída tolera esses casos. A intenção é cortada em 500 caracteres, a vazia recebe o título do rascunho, e o excedente de 20 alvos é descartado. Vale também para a intenção das propostas.
- **Teste de regressão:** os quatro casos acima, partindo de `parseIssueAuthorOutput` e terminando em um rascunho válido.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/issue-author src/application/services/map-links` → passa com os casos novos.

#### I-2 (Importante) — O corte de 20 alvos descarta as primeiras sugestões
- **Onde:** `packages/api/src/application/services/map-links/suggestedTargets.ts:15` — `targets.slice(targets.length - MAX_MAP_TARGETS)`
- **Contra:** premissa da task_03, "a origem entra e sai a última sugestão"; §15
- **Problema:** com 20 sugestões e a origem ausente, sai a primeira. Com 25, saem as cinco primeiras. O corte também acontece antes da segunda remoção de repetidos.
- **Correção esperada:** manter as primeiras sugestões, reservar lugar para a origem e descartar do fim.
- **Teste de regressão:** 20 sugestões mais a origem → as 19 primeiras e a origem; 25 sugestões → as 20 primeiras, conferidas pelo ID.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/suggestedTargets.test.ts` → passa com os casos novos.

#### I-3 (Importante) — O refinamento troca a revisão base e o nome de alvos que já existiam
- **Onde:**
  - `packages/api/src/application/services/map-links/suggestedTargets.ts:34` — `baseRevision: snapshot.revision`
  - `packages/api/src/controllers/taskWorkerController.ts:75` — o rascunho atual só informa se é o primeiro
- **Contra:** BR-06, B-09, REQ-011, §15 ("os preserva depois")
- **Problema:** se o mapa avançou, um alvo que a IA devolveu igual recebe a revisão e o nome atuais. A história do vínculo se perde, e a tela mostra "Alvos no mapa" como mudança mesmo sem mudança.
- **Correção esperada:** alvo que já está no rascunho atual mantém `baseRevision`, `name` e `type`. Só a operação e a intenção vêm da sugestão.
- **Teste de regressão:** rascunho com alvo na revisão 3, mapa na 9 com a entidade renomeada, e refinamento que devolve o mesmo alvo → `mapTargets` idêntico.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/suggestedTargets.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts` → passam com o caso novo.

#### M-6 (Menor) — As instruções do agente se contradizem
- **Onde:** `packages/api/resources/agents/issue-author/rules.md:23` e `:27`
- **Contra:** REQ-005 e REQ-006
- **Problema:** a linha 23 manda usar "exactly these properties" com um JSON sem `mapTargets` nem `newMapEntities`. A linha 27 pede os dois campos.
- **Correção esperada:** o JSON de exemplo inclui os dois campos, no formato do esquema real e sem `proposalId` (B-1).
- **Teste de regressão:** não se aplica.
- **Conferência:** `sed -n 23p packages/api/resources/agents/issue-author/rules.md | grep -c '"mapTargets".*"newMapEntities"'` → `1`.

### task_02 — Origem e alvos salvos

#### B-2 (Bloqueante) — Conexão escolhida no seletor é salva com UUIDs no nome
- **Onde:**
  - `packages/api/src/application/services/map-links/savedTargets.ts:28` — `` `${item.sourceId} → ${item.targetId}` ``
  - `packages/api/src/application/services/map-links/originTarget.ts:14` e `packages/api/src/application/services/map-links/suggestedTargets.ts:65` — a versão correta, duplicada
- **Contra:** REQ-019 e §15 (`name`)
- **Problema:** a sondagem devolveu `"id-api → id-db"` no lugar de "API → Banco". Esse nome aparece no rascunho e vai para o texto público da issue no GitHub. Nenhum teste salva uma conexão.
- **Correção esperada:** o nome usa os nomes das duas entidades, com uma única função compartilhada pelos três arquivos.
- **Teste de regressão:** salvar pelo router um alvo de conexão → `name` igual a "API → Banco", e o corpo publicado traz esse texto.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/savedTargets.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-targets-draft.test.ts` → passam com os casos novos; `grep -n "sourceId} →" packages/api/src/application/services/map-links/savedTargets.ts` → nenhuma saída.

#### I-4 (Importante) — Repetir o envio pelo mapa falha quando o mapa muda
- **Onde:**
  - `packages/api/src/infra/database/dao/tasks/drizzleTaskCommandDao.ts:17` — o hash inclui `input.mapOrigin` inteiro
  - `packages/api/src/application/services/map-links/conversationOrigin.ts:11` — inclui `operation` e `baseRevision`, lidos do mapa
  - `packages/api/src/controllers/tasksController.ts:49` a `:51` — valida o item antes de procurar o recibo
- **Contra:** §16, fluxo "Da conversa ao rascunho" (repetições válidas), e V-02f
- **Problema:** achado por leitura do código. Se a resposta do primeiro envio se perder e o mapa avançar, a mesma `requestKey` com o mesmo pedido volta como `request_key_reused`. Se o item tiver sido removido, volta `map_target_invalid`. A pessoa vê erro, embora a tarefa exista.
- **Correção esperada:** o hash usa só `{ kind, itemId }`, e o recibo é encontrado antes da validação do item. Sem origem, o hash continua igual ao atual.
- **Teste de regressão:** enviar com origem, avançar a revisão do mapa e repetir → mesma tarefa. Enviar, remover o item e repetir → mesma tarefa.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-origin-start.test.ts` → passa com os casos novos.

### task_04 — Publicação

#### I-6 (Importante) — Recusas de publicação não são registradas
- **Onde:**
  - `packages/api/src/controllers/taskPublicationController.ts:54`
  - `packages/api/src/controllers/taskPublicationWorkerController.ts:32`
- **Contra:** §19, "Recusas de publicação registram o motivo e o ID da tarefa"; NFR-04
- **Problema:** nenhum dos dois caminhos registra a recusa, e não há registro central de erros no tRPC.
- **Correção esperada:** cada recusa da guarda registra o motivo e o ID da tarefa, sem nomes de itens nem intenções.
- **Teste de regressão:** recusa por falta de alvo e por alvo removido, na API e no worker → um registro com motivo e `taskId`, sem o nome "API removida".
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-target-publication.test.ts test/map-target-worker.test.ts` → passa com os casos novos.

### task_05 — Aceite da proposta

#### M-1 (Menor) — A migration 0083 não está na spec, e o rollback falha com aceites gravados
- **Onde:**
  - `packages/api/drizzle/0083_task_map_entity_acceptance.sql`
  - `packages/api/drizzle/0083_task_map_entity_acceptance_rollback.sql`
  - `docs/specs/issues-vinculadas-ao-mapa/spec.md:249` e `:407`
- **Contra:** §14 e §20, que citam só a 0082
- **Problema:** a migration é necessária para gravar o recibo do aceite, mas não foi registrada na spec. O rollback recria o check sem `acceptMapEntity`, e o PostgreSQL o recusa se já houver um recibo dessa ação. Nenhum teste cobre esse rollback.
- **Correção esperada:** §14 e §20 citam a 0083 e a ordem do rollback (0083 antes da 0082). O rollback apaga os recibos `acceptMapEntity` antes de recriar o check.
- **Teste de regressão:** com um recibo `acceptMapEntity` gravado, o rollback e a reaplicação da 0083 funcionam.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-map-links-migration.test.ts` → passa com o caso novo; `grep -c 0083 docs/specs/issues-vinculadas-ao-mapa/spec.md` → 2 ou mais.

#### M-7 (Menor) — A recusa por pai removido mostra um nome interno
- **Onde:**
  - `packages/api/src/infra/database/dao/map-links/mapEntityAcceptancePlan.ts:13` — `"proposal-parent"`
  - `packages/api/src/infra/database/dao/map-links/drizzleMapEntityAcceptanceDao.ts:65` — repassa o texto à tela
- **Contra:** REQ-008, "mostrar o motivo"
- **Problema:** a pessoa lê "A entidade de referência proposal-parent não foi encontrada."
- **Correção esperada:** o motivo diz que a entidade onde a parte nova entraria não está mais no mapa, sem o termo interno.
- **Teste de regressão:** em `map-entity-acceptance.test.ts:27`, conferir o texto do motivo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-entity-acceptance.test.ts` → passa com o texto conferido.

### task_06 — Vínculos

#### I-5 (Importante) — Proposta sem decisão impede tirar o último vínculo
- **Onde:** `packages/api/src/infra/database/dao/map-links/mapLinkWriter.ts:56` — `mapTargets.length > 0`
- **Contra:** REQ-026 e BR-02, "Proposta de entidade sem decisão não conta"
- **Problema:** achado por leitura. Uma issue publicada sem alvo válido, só com uma proposta, é tratada como "publicada com alvo". Um vínculo adicionado depois não pode mais ser tirado.
- **Correção esperada:** contar só alvos de entidade ou conexão existentes.
- **Teste de regressão:** issue publicada só com `new_entity` e um vínculo → a remoção é aceita.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-links-edit.test.ts` → passa com o caso novo.

#### M-3 (Menor) — A lista de vínculos do trabalho não tem ordem definida
- **Onde:** `packages/api/src/infra/database/dao/map-links/mapLinksByTask.ts:9`
- **Contra:** REQ-021
- **Problema:** sem `ORDER BY`, a ordem pode mudar depois de uma edição.
- **Correção esperada:** ordenar por criação e, em empate, por ID.
- **Teste de regressão:** editar o primeiro de dois vínculos → a ordem não muda.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-links-read.test.ts` → passa com o caso novo.

### Várias tarefas

#### I-7 (Importante) — Testes atribuídos que não existem
- **Onde:**
  - `packages/api/test/issue-author-map.test.ts` — V-02u: refinamento pelo worker que tira a origem; prompt sem o UUID dos alvos
  - `packages/api/test/map-origin-start.test.ts:29` — V-02d: o "outro projeto" é um ID inexistente
  - `packages/api/test/map-targets-draft.test.ts:24` — V-03b: o "outro projeto" é um ID inexistente
  - `packages/api/test/map-targets-draft.test.ts:42` — V-03f: tirar um alvo
  - `packages/api/test/map-targets-refinement.test.ts:17` — V-03g com os 8 campos; V-03h no descarte
  - `packages/api/test/map-target-publication.test.ts` — V-04h, V-04i, V-04j e V-04k
  - `packages/api/test/map-links-publication.test.ts` — V-05b (incerta e depois confirmada) e V-05c (item removido após o envio)
  - `packages/api/test/map-links-edit.test.ts:67` — V-07i na parte `deletion_fenced`
  - `packages/api/test/map-links-router.test.ts:38` — V-08d nos cinco procedimentos; V-08f com tarefa, vínculo e item reais de outro projeto
  - `packages/api/test/map-links-read.test.ts:28` — V-09b na ordem; V-09c; V-09d além do planejamento; V-09g com 1.000 vínculos
  - `packages/api/test/task-map-links-migration.test.ts:17` e `:34` — V-13b com intenção de 501 e sem item; V-13c com conexão repetida e com outra tarefa; V-13e com as entidades preservadas
- **Contra:** §23 e §24, "V-01 a V-16 implementados"; "Testes atribuídos" das tarefas 01 a 04 e 06
- **Problema:** as tarefas estão `completed` sem esses casos. Ficam sem prova o isolamento entre projetos, a publicação de rascunho antigo, o vínculo na confirmação tardia e o limite de 300 ms.
- **Correção esperada:** cada caso da lista existe no nível que a tarefa pede, com valores esperados tirados da spec. Se um deles revelar defeito, o defeito é corrigido junto.
- **Teste de regressão:** os próprios casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts test/map-origin-start.test.ts test/map-targets-draft.test.ts test/map-targets-refinement.test.ts test/map-target-publication.test.ts test/map-links-publication.test.ts test/map-links-edit.test.ts test/map-links-router.test.ts test/map-links-read.test.ts test/task-map-links-migration.test.ts` → passa, com o ID de cada caso no nome do teste.

#### I-8 (Importante) — Testes que passam mesmo com o comportamento quebrado
- **Onde:**
  - `packages/api/test/issue-author-map.test.ts:32` — V-02s: nega `"id-api"`, texto que nunca existiria, pois o ID real é um UUID
  - `packages/api/test/issue-author-map.test.ts:27` — V-02s: não confere operação nem intenção
  - `packages/api/test/issue-author-map.test.ts:35` — V-02t: não confere a ausência do índice no prompt
  - `packages/api/src/application/services/map-links/mapTargetSection.test.ts:15` — V-01b: não passa por `renderIssueBody`, então não prova a posição após "Objetivo"
  - `packages/api/src/application/services/map-links/mapTargetSection.test.ts:23` — V-01c: trecho parcial que passa com um delimitador só, o que deixaria `@ana` ativo
  - `packages/api/test/map-entity-acceptance.test.ts:11` — V-06a: não confere a posição no mapa
  - `packages/api/test/map-entity-acceptance.test.ts:29` e `:37` — V-06d e V-06e: não conferem o texto do motivo
- **Contra:** §23 e a skill `software-testing`
- **Problema:** o contraexemplo de cada caso não faria o teste falhar. O caso de V-01c protege contra notificar pessoas no GitHub.
- **Correção esperada:** comparar com o valor completo exigido pela spec. Nos prompts, negar os IDs reais criados no teste.
- **Teste de regressão:** os próprios casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/mapTargetSection.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts test/map-entity-acceptance.test.ts` → passam; `grep -n "id-api" packages/api/test/issue-author-map.test.ts` → nenhuma saída.

#### M-2 (Menor) — A spec não registra o que já foi decidido ou ajustado
- **Onde:** `docs/specs/issues-vinculadas-ao-mapa/spec.md`, §13, §15 e "Histórico"
- **Contra:** regra de manter a spec como contrato; decisão da operadora registrada em `task_09.md:77`
- **Problema:** faltam quatro pontos: `tasks.byId` abre a issue importada só para leitura; `tasks.byId` devolve `requiresMapTarget`; a saída da IA usa `kind`, `alias` e `parentAlias`; `mapLinks.byItem` aceita `limit`, e `update` e `remove` recebem `taskId`.
- **Correção esperada:** em §15, a tabela de procedimentos ganha `tasks.byId` ("+ `requiresMapTarget`; issue importada abre só para leitura") e as entradas reais de `byItem`, `update` e `remove`. O bloco da saída da IA passa a ser `{ kind, alias, operation, intent }` e `{ name, type, parentAlias, technology, responsibility, intent }`. O "Histórico" recebe uma linha com a data e a decisão.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -nE "parentAlias|requiresMapTarget|tasks.byId" docs/specs/issues-vinculadas-ao-mapa/spec.md` → ao menos uma linha para cada termo.

#### M-4 (Menor) — Arquivos acima de 100 linhas
- **Onde:**
  - `packages/api/src/controllers/tasksController.ts` — 103 linhas (eram 94)
  - `packages/api/src/routers/tasks.ts` — 103 (eram 98)
  - `apps/web/src/test/setup.ts` — 102 (eram 100)
- **Contra:** `code-standards.md`, "File Size"; `_tasks.md`, "extraia antes de acrescentar"
- **Problema:** os três passaram do limite neste trabalho. `packages/api/src/infra/database/schema.ts` (148) já passava antes, com 146, e fica fora.
- **Correção esperada:** extrair uma responsabilidade de cada arquivo, sem mudar comportamento.
- **Teste de regressão:** não se aplica.
- **Conferência:** `wc -l packages/api/src/controllers/tasksController.ts packages/api/src/routers/tasks.ts apps/web/src/test/setup.ts` → todos com até 100.

#### M-5 (Menor) — Convenções de código
- **Onde:**
  - `packages/api/src/application/services/tasks/taskContracts.ts:6` — import no meio do arquivo
  - `packages/api/src/controllers/taskWorkerController.ts:73` — tipo com `import("...")` embutido
  - `packages/api/src/application/database/dao/mapLinkDao.ts:5` — tipo com `import("...")` embutido
  - `packages/api/src/application/services/map-links/mapLinkService.ts:10` — 4 parâmetros; `taskReads` e `itemReads` nunca são passados
  - `packages/api/src/infra/database/dao/map-links/mapEntityAcceptancePlan.ts:11` — `mapRevisionRow` devolve um plano, não uma linha
  - `packages/api/src/application/services/map-links/mapTargetSection.test.ts:9` — `describe` desalinhado
- **Contra:** `code-standards.md`, "Parameters" e nomes claros
- **Problema:** pontos que confundem a leitura, sem efeito no comportamento.
- **Correção esperada:** imports no topo, construtor com dois parâmetros, nome que descreva o plano e recuo corrigido.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -nE 'import\("|taskReads|itemReads|mapRevisionRow' packages/api/src/controllers/taskWorkerController.ts packages/api/src/application/database/dao/mapLinkDao.ts packages/api/src/application/services/map-links/mapLinkService.ts packages/api/src/infra/database/dao/map-links/*.ts` → nenhuma saída; `pnpm --dir packages/api typecheck` → sem erros.

## O que depende de você
- **Decisão:** confirmar as premissas P-01 a P-05 (§11). Opções: manter ou corrigir alguma. Recomendação: manter, porque o código já as segue e nenhuma causou problema.
- **Verificação manual:** com Claude Code e com Codex reais, gerar um rascunho que cite partes existentes e uma parte nova. Conferir se os alvos fazem sentido e, depois do lote 1, aceitar a parte nova. Os testes usam respostas roteirizadas da IA.
- **Verificação manual:** publicar uma issue de teste e conferir no GitHub a seção "Alvos no mapa", com crase e `@nome` na intenção. Na hora do merge, a migration 0081 (`ajuste-rapido`) precisa entrar antes da 0082 e da 0083.

## Falhas preexistentes
- Nenhuma falha.
- 18 jornadas de `task-workspace.spec.ts:88` e `work-workspace.spec.ts:45` são puladas por `test.fixme`. Os dois arquivos não têm diferença em relação a `ce33e10`. Essas jornadas não contam como verificadas.

## Divergências entre o relatório do implementador e a evidência
- Tarefas 01 a 04 e 06 estão `completed` → faltam os testes atribuídos listados em I-7.
- Tarefa 03 concluída → `issueAuthorImages.test.ts`, alterado neste trabalho, falha (B-3).
- Tarefas 01 a 06 deixaram todos os "Testes atribuídos" desmarcados, apesar do status. Registro apenas; não é achado.
- Tarefa 09 relatou V-14, V-15, V-16 e CA-10 passando → confirmado nesta sessão, sem instabilidade.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1, B-2, B-3, I-1, I-2, I-3, M-6 | task_02, task_03 | — |
| 2 | backend | high | I-4, I-5, I-6, M-1 (SQL e teste), M-3, M-4, M-5, M-7 | task_01, task_02, task_04, task_05, task_06 | 1 |
| 3 | test | high | I-7, I-8 | task_01 a task_06 | 1, 2 |
| 4 | docs | low | M-1 (spec), M-2 | task_05, task_09 | 1 |

**Podem rodar em paralelo:** 2 e 4, depois do lote 1 (arquivos disjuntos).

### Lote 1 — Alvos e propostas vindos da IA e do seletor · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-001.md` (B-1, B-2, B-3, I-1, I-2, I-3 e M-6), a `spec.md` (§7, §15), a `task_03.md`, `AGENTS.md` e `.agents/rules/code-standards.md`.
> 1. **B-1** (task_03) — `issueAuthorOutputSchema.ts`, `suggestedTargets.ts`, `resources/agents/issue-author/rules.md`: o servidor gera `proposalId` como UUID, a IA deixa de informá-lo, e uma proposta igual mantém o ID no refinamento (REQ-007). Não afrouxe o UUID em `schemas/tasks.ts`. Teste: saída bruta da IA → rascunho → aceite pelo router.
> 2. **B-2** (task_02) — `savedTargets.ts`, `originTarget.ts`, `suggestedTargets.ts`: uma só função monta "Origem → Destino" com os nomes das entidades (REQ-019). Teste: salvar uma conexão pelo router.
> 3. **B-3** (task_03) — `issueAuthorPrompt.ts`: sem mapa e sem origem, omitir as linhas `mapIndex` e `mapOrigin`. Não mude o texto esperado de `issueAuthorImages.test.ts`.
> 4. **I-1** — `issueAuthorOutputSchema.ts`, `suggestedTargets.ts`: cortar a intenção em 500, usar o título quando vier vazia e descartar o excedente de 20, sem perder o rascunho (§15). Testes a partir de `parseIssueAuthorOutput`.
> 5. **I-2** — `suggestedTargets.ts`: descartar do fim e reservar lugar para a origem.
> 6. **I-3** — `suggestedTargets.ts`, `taskWorkerController.ts`: alvo já presente no rascunho mantém `baseRevision`, `name` e `type` (BR-06, B-09).
> 7. **M-6** — `rules.md`: o JSON de exemplo inclui `mapTargets` e `newMapEntities`.
>
> Restrições: arquivos `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros, sem comentários, sem dependências novas; esquema da IA com até 10 níveis; registros sem nomes nem intenções (NFR-04). Não defina `TEST_DATABASE_URL`. Não rode suíte completa nem e2e.
> Ao terminar, rode a Conferência de cada achado e mostre a saída de: `pnpm --dir packages/api exec vitest run src/infra/issue-author src/application/services/map-links src/controllers/taskWorkerController.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts test/issue-author-images.test.ts test/map-targets-draft.test.ts test/map-entity-acceptance-router.test.ts` e `pnpm --dir packages/api typecheck`. Registre em `reviews/correcoes-001.md`.

### Lote 2 — Repetição do envio, vínculos, registros e limpeza · backend · high

> Depois do lote 1. Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-001.md` (I-4, I-5, I-6, M-1, M-3, M-4, M-5 e M-7), a `spec.md` (§7, §16, §19), `AGENTS.md`, `.agents/rules/code-standards.md` e a skill `layered-backend`.
> 1. **I-4** (task_02) — `drizzleTaskCommandDao.ts`, `tasksController.ts`: o hash usa só `{ kind, itemId }`, e o recibo é lido antes de validar o item. Sem origem, o hash não muda. Testes: repetir após o mapa avançar e após o item ser removido.
> 2. **I-5** (task_06) — `mapLinkWriter.ts`: só alvos de entidade ou conexão contam para o último vínculo (REQ-026, BR-02).
> 3. **I-6** (task_04) — `taskPublicationController.ts`, `taskPublicationWorkerController.ts`: registrar motivo e ID da tarefa em cada recusa, sem nomes de itens (§19, NFR-04).
> 4. **M-1** (task_05) — `0083_task_map_entity_acceptance_rollback.sql`: apagar os recibos `acceptMapEntity` antes de recriar o check, com teste. Não altere a 0082 nem a 0083 de ida.
> 5. **M-7** (task_05) — `mapEntityAcceptancePlan.ts`, `drizzleMapEntityAcceptanceDao.ts`: motivo sem `proposal-parent`.
> 6. **M-3** (task_06) — `mapLinksByTask.ts`: ordenar por criação e ID.
> 7. **M-4** e **M-5** — extrair de `tasksController.ts`, `routers/tasks.ts` e `apps/web/src/test/setup.ts` até 100 linhas; ajustar imports, construtor, nome e recuo nos locais do relatório.
>
> Restrições: as mesmas do lote 1. M-4 e M-5 não mudam comportamento.
> Ao terminar, rode a Conferência de cada achado e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/map-links src/controllers/tasksController.test.ts src/controllers/taskPublicationController.test.ts src/controllers/taskPublicationWorkerController.test.ts src/controllers/taskWorkerController.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-origin-start.test.ts test/map-links-edit.test.ts test/map-links-read.test.ts test/map-links-router.test.ts test/map-target-publication.test.ts test/map-target-worker.test.ts test/map-entity-acceptance.test.ts test/map-entity-acceptance-race.test.ts test/map-entity-acceptance-router.test.ts test/task-map-links-migration.test.ts test/task-api-commands.test.ts`, `pnpm --dir apps/web exec vitest run src/features/issues/map-targets src/features/issues/issue-composer`, `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint`. Registre em `reviews/correcoes-001.md`.

### Lote 3 — Testes que faltam e testes fracos · test · high

> Depois dos lotes 1 e 2. Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-001.md` (I-7 e I-8), a `spec.md` (§23), os "Testes atribuídos" das tarefas 01 a 06 e a skill `software-testing`.
> 1. **I-7** — crie cada caso listado, com o ID (por exemplo, V-08f) no nome do teste. Comece pelos de maior risco: V-08d, V-08f, V-02d e V-03b com dados reais de um segundo projeto; V-04h a V-04k; V-05b e V-05c; V-02u.
> 2. **I-8** — reescreva as asserções listadas para comparar com o valor exigido pela spec. Para cada uma, confirme que o contraexemplo faria o teste falhar.
>
> Restrições: Postgres real da suíte de integração; GitHub e IA dublados; valores esperados vindos da spec; arquivos até 100 linhas; não aumente `testTimeout`. Se um caso novo revelar um defeito, corrija-o e registre. No V-09g, meça no servidor e prepare os dados fora da medição.
> Ao terminar, mostre a saída das Conferências de I-7 e I-8, de `pnpm --dir packages/api typecheck` e, por último e sozinho, de `pnpm --dir apps/web e2e:prepare` seguido de `pnpm --dir apps/web exec playwright test e2e/map-linked-issues.spec.ts e2e/application-map-adjust.spec.ts`. Registre em `reviews/correcoes-001.md`.

### Lote 4 — Spec atualizada · docs · low

> Depois do lote 1. Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-001.md` (M-1 e M-2).
> 1. **M-1** — `spec.md`, §14 e §20: citar a migration 0083 (ação `acceptMapEntity` no check de `task_command_receipts`) e a ordem do rollback, 0083 antes da 0082, com a perda dos recibos de aceite.
> 2. **M-2** — `spec.md`, §13, §15 e "Histórico": aplicar o texto descrito no achado, conferindo os nomes no código já corrigido pelo lote 1.
>
> Restrições: mude só esses trechos; não altere requisitos, tarefas nem status.
> Ao terminar, mostre a saída das Conferências de M-1 (o `grep`) e de M-2 e de `git diff --check`. Registre em `reviews/correcoes-001.md`.
