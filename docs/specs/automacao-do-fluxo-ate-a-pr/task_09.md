---
status: completed
title: Documentos e jornadas ponta a ponta
type: test
complexity: high
---

# Task 09: Documentos e jornadas ponta a ponta

## Visão geral
Fecha a feature: registra as exceções nas specs que ela altera, atualiza o `PRODUCT.md` e prova as duas jornadas no navegador. A rodada de e2e é a última mini-tarefa e acontece uma vez só, em um comando.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- US-01 a US-03 e US-05 ponta a ponta, pela tela.
- §24: specs de publicação, Regressão e revisão direta com a exceção registrada, e `PRODUCT.md` atualizado.
- Não muda (§9): os fluxos manuais das etapas continuam passando nos e2e atuais.

## Interfaces
- **Consome:** tudo das tasks 01 a 08; `writeSessionScript`, `stageBar`, `stageTab`, `publicationScript`, `REGRESSION_SCRIPT`, `DIRECT_REVIEW_ROUTE_SCRIPT` e as seeds de `apps/web/e2e/fixtures`.
- **Produz:** `apps/web/e2e/automation.spec.ts` e `apps/web/e2e/automation-direct.spec.ts`.

## Mini-tarefas

- [x] **09.1 — Exceções nas specs e no produto**
  - **Arquivos:** `docs/specs/publicacao-com-commits-e-pr/spec.md` (worktree mantida depois da PR automática), `docs/specs/etapa-de-regressao/spec.md` (correção pedida pela automação), `docs/specs/revisao-simples-na-execucao-direta/spec.md` (limite de rodadas com automação), `apps/web/PRODUCT.md`
  - **Testes:** nenhum automatizado: é texto de documentação
  - **Pronto quando:** `rg -l "automacao-do-fluxo-ate-a-pr" docs/specs/publicacao-com-commits-e-pr/spec.md docs/specs/etapa-de-regressao/spec.md docs/specs/revisao-simples-na-execucao-direta/spec.md` lista as três, e `rg -n "Automatizar até a PR" apps/web/PRODUCT.md` encontra o fluxo novo
- [x] **09.2 — Roteiros e jornadas escritos**
  - **Arquivos:** `apps/web/e2e/fixtures/automationScripts.ts`, `apps/web/e2e/automation.spec.ts` e `apps/web/e2e/automation-direct.spec.ts` (criar); seeds em `apps/web/e2e/fixtures` só se faltar algo
  - **Testes:** escreve V-14 e V-15, que rodam na 09.3
  - **Pronto quando:** `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros, e `pnpm --dir apps/web exec playwright test --list e2e/automation.spec.ts e2e/automation-direct.spec.ts` lista as duas jornadas
- [x] **09.3 — Rodada única de e2e**
  - **Arquivos:** nenhum novo; correções no que a rodada mostrar
  - **Testes:** V-14, V-15
  - **Pronto quando:** depois de `pnpm --dir apps/web e2e:prepare`, este comando passa sem spec pulado: `pnpm --dir apps/web test:e2e e2e/automation.spec.ts e2e/automation-direct.spec.ts e2e/plan-run.spec.ts e2e/review-fix-batches.spec.ts e2e/qa-cycle.spec.ts e2e/regression-cycle.spec.ts e2e/publication.spec.ts e2e/direct-execution-review.spec.ts e2e/work-stage-layout.spec.ts e2e/work-transfer.spec.ts`
  - **Nota:** só comece com o typecheck, o lint e os testes das tasks 01 a 08 passando, e sem outro teste rodando ao mesmo tempo.

## Detalhes de implementação
Skills: `e2e-environment` e `software-testing`; regra `.agents/rules/e2e-testing.md`.

**Como tratar a rodada (vale sobre qualquer outra instrução):**
- Um e2e que falhar é repetido uma vez, sozinho. Se passar, registre como instável e siga.
- Se falhar de novo, leia o `error-context.md` e a captura antes de mudar algo. Depois de corrigir, repita só ele.
- Se nada na mudança explicar a falha, registre-a com a evidência para a operadora decidir. Não monte outra cópia do repositório para comparar.
- Não repita um e2e que já passou se o código do fluxo dele não mudou.
- Não rode o e2e completo nem a suíte completa: a etapa de Regressão roda os testes unitários e de integração.

**Jornada V-14:**
- Semeie as tarefas concluídas, para a primeira etapa ser a Revisão. Use worktree publicada (`addPublishedWorktree`), como em `publication.spec.ts`.
- O relatório com ressalvas precisa de `lotes: 0`. Com lotes, o Flow Dev corrige sozinho as primeiras ressalvas, e a pausa não acontece.
- Roteiros por finalidade: `review`, `regression` e o padrão, que a publicação usa.
- Se a geração das instruções de teste manual entrar no caminho, dê a ela um roteiro `manual_test` curto: a automação espera por ela.

**Jornada V-15:** parta de `direct-execution-review.spec.ts` e troque "Aprovar critérios" por "Aprovar e automatizar".

**Tempo:** cada teste tem 30 s. Se a jornada não couber, encurte os roteiros ou divida-a; não aumente o limite.

### Arquivos relevantes
- `apps/web/e2e/{regression-cycle,publication,direct-execution-review}.spec.ts`: moldes das jornadas.
- `apps/web/e2e/warmUpServer.ts`: aquecimento das rotas.

### Arquivos afetados
- As três specs, `apps/web/PRODUCT.md` e `apps/web/e2e/`.

### Decisões relacionadas
- §22: as jornadas são curtas; o percurso completo com QA e plano está em V-03 e V-08, na integração.

## Premissas
- A lista de e2e existentes cobre os fluxos alterados: plano, Revisão, QA, Regressão, publicação, execução direta, área fixa das abas e troca de máquina.

## Testes atribuídos
- [x] V-14: tarefas concluídas → "Automatizar até a PR", confirmar → Revisão com ressalvas → a faixa mostra "A Revisão terminou com ressalvas" → aceitar na etapa → a Regressão e a Publicação começam sem clique → "PR aberta" com o link da PR #57, e a worktree continua no disco · Playwright, banco e agente roteirizado
- [x] V-15: cartão de critérios → "Aprovar e automatizar", confirmar → faixa "Automação em andamento · Execução" → revisão da execução aprovada → a Regressão começa sem clique · Playwright, banco e agente roteirizado

## Critérios de sucesso
- As 3 mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- V-14 e V-15 passando, sem spec pulado; instáveis e falhas sem explicação registradas com a evidência.
- Nenhuma suíte completa executada nesta tarefa.

## Registro de execução

### 2026-12-26

**09.1.** As três specs e o `PRODUCT.md` receberam as exceções. Os dois `rg` do "Pronto quando" encontram o esperado.

**09.2.** Criados `automationScripts.ts`, `automation.spec.ts` e `automation-direct.spec.ts`. `regressionCycleScripts.ts` passou a exportar `CLEAN_REPORT` (arquivo fora da lista, para não duplicar o relatório). Typecheck e lint sem erros (um aviso antigo em `useConversationScroll.ts`); `--list` mostra V-14 e V-15.

**Correções fora dos arquivos listados**, achadas ao preparar e rodar as jornadas:
- API: a automação só considerava as tarefas concluídas quando havia execução do plano `completed`. Agora o `AutomationSituationReader` lê o conjunto de tarefas (US-06 cen. 1), e a decisão de Execução ignora a pausa antiga do plano quando tudo está concluído.
- Web: o formulário "Aprovar e automatizar", aberto de dentro da conversa, ficava cortado pelo `mask-image` e por baixo do terminal. `AutomationFormAction` agora monta o diálogo no `dialog` do terminal.
- Web: o botão "Automatizar até a PR" ocupava uma linha própria e estourava a área fixa (255 px para um máximo de 252 px, V-11c). Agora fica na linha dos limites das contas.

**09.3.** `e2e:prepare` e o comando do "Pronto quando" (12 testes): 3 passaram e 9 falharam em lote.
- Instáveis (falharam em lote e passaram sozinhos, sem mudança de código): `direct-execution-review` V-12, `plan-run` V-10, `publication` V-12, `qa-cycle` V-11b, `regression-cycle` V-12a, `work-transfer` V-12.
- Falharam de novo sozinhos e foram corrigidos: V-14 (o roteiro semeava Execução direta; passou a `tech_spec`), V-15 (diálogo encoberto) e `work-stage-layout` V-11c (área fixa).
- Depois das correções: V-15, V-11a, V-11b e V-11c passaram juntos; a V-14 falhou só num seletor ambíguo e passou sozinha depois do ajuste.
- `work-stage-layout` V-11a e V-11b e `review-fix-batches` V-13 passaram. Nenhum spec foi pulado.

Verificações: testes unitários e de integração das tasks 01 a 09 na API, testes de componente afetados na web (22 arquivos, 179 testes), typecheck dos dois pacotes e lint da web. Nenhuma suíte completa nem e2e completo.

