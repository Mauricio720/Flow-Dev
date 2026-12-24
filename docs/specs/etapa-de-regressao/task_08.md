---
status: completed
title: Jornada ponta a ponta, skills e verificação final
type: test
complexity: high
---

# Task 08: Jornada ponta a ponta, skills e verificação final

## Visão geral
Prova que as partes funcionam juntas, alinha as skills e o `AGENTS.md` à regra nova e roda as verificações da Definição de pronto. A mudança do `AGENTS.md` fica por último porque, durante a implementação, valem as regras atuais.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- US-03 a US-05 de ponta a ponta.
- DEC-03 (skills): as skills ganham a exceção que evita contradizer o pedido.
- Não muda (§9): usadas fora do Flow Dev, as skills DEVEM CONTINUAR rodando a suíte completa quando o pedido não a reservar para outra etapa.
- Definição de pronto (§24).

## Interfaces
- **Consome:** tudo das tasks 01 a 07; `writeSessionScript`, `seedReviewedWork`, `seedAcceptedReviewCycle`, `stageBar` e `stageTab` (`apps/web/e2e/fixtures`).
- **Produz:** `apps/web/e2e/regression-cycle.spec.ts`; skills e `AGENTS.md` coerentes com BR-01.

## Mini-tarefas

- [x] **08.1 — Jornada: bloqueada, quebra, correção, aprovação e publicação liberada**
  - **Arquivos:** `apps/web/e2e/regression-cycle.spec.ts` e `apps/web/e2e/fixtures/regressionCycleScripts.ts` (criar), `apps/web/e2e/fixtures/sessionScript.ts` (finalidades `regression` e `regression_execute`), `apps/web/e2e/fixtures/regressionCycleSeed.ts` (se precisar)
  - **Testes:** V-12a
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/regression-cycle.spec.ts` passa, sem spec pulado
- [x] **08.2 — Exceção nas skills e regra no `AGENTS.md`**
  - **Arquivos:** em `.agents/skills` e `.claude/skills`: `qa-execution/SKILL.md`, `qa-execution/references/{fix-loop,status-and-reporting}.md`, `qa-execution/assets/report-template.md`, `qa-report/SKILL.md`, `spec-conformance/SKILL.md`, `spec-to-tasks/SKILL.md`; `.claude/skills/direct-executor/SKILL.md`; `AGENTS.md`
  - **Testes:** nenhum automatizado: é texto lido por agentes (§22, "sem prova automática")
  - **Pronto quando:** `diff -rq .agents/skills .claude/skills` acusa só `direct-executor`, que já existe só no Claude; `rg -n "full automated suite|full suite" .claude/skills --glob '*.md'` mostra a exceção junto de cada exigência nas skills listadas
  - **Nota:** leia a skill `skill-creator` antes. A exceção é condicional: "se o pedido reservar a suíte completa para outra etapa, não a rode".
- [x] **08.3 — Definição de pronto**
  - **Arquivos:** nenhum novo; corrija aqui só o que as verificações apontarem
  - **Testes:** suítes completas
  - **Pronto quando:** `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` e `pnpm --dir apps/web test:e2e e2e/regression-cycle.spec.ts e2e/qa-cycle.spec.ts e2e/qa-bugs.spec.ts e2e/publication.spec.ts e2e/direct-execution-review.spec.ts` passam, com cada resultado anotado no registro

## Detalhes de implementação
Skills: `e2e-environment`, `skill-creator`. Leia `.agents/rules/e2e-testing.md`.

Roteiro de V-12a: a sessão `regression` grava, na rodada 1, um relatório com 1 linha `feature` e a correção sugerida, com `etapa: quebras`, e espera mensagem; na rodada 2, um relatório sem falhas, com `etapa: aprovada`. A sessão `regression_execute` altera um arquivo de código e grava `etapa: regressao`. Os caminhos dos relatórios levam a data do dia; os roteiros do QA usam nomes fixos, aceitos porque o leitor confere a pasta e a atualização, não o nome.

O trabalho precisa de revisão **aceita** e de Issue com número, para a publicação só depender da Regressão. O diálogo do terminal abre sozinho após iniciar e cobre a tela: feche-o antes de seguir, como em `qa-cycle.spec.ts`.

No `AGENTS.md`, a seção "Verificação" passa a separar o que roda durante o trabalho (BR-01) do que roda na Regressão (suíte completa de cada pacote e e2e completo). Mantenha as orientações de ambiente, de `testTimeout` e do PostgreSQL descartável.

### Arquivos relevantes
- `apps/web/e2e/qa-cycle.spec.ts` e `apps/web/e2e/fixtures/qaCycleScripts.ts`: moldes.
- `.claude/skills/e2e-environment/SKILL.md`: preparação do ambiente.

### Arquivos afetados
- Skills espelhadas, `AGENTS.md` e finalidades dos roteiros de e2e.

### Decisões relacionadas
- DEC-03 (§17) e a nota final do §24.

## Premissas
- Se agentes reais obedecem à regra e quanto tempo o fluxo ganha não têm prova automática (§22). Ficam para o teste manual que você faz depois de tudo.

## Testes atribuídos
- [x] V-12a: publicação bloqueada com "Publique depois da Regressão aprovada ou aceita" → iniciar → "1 quebra da feature" e "Aguardando você" → corrigir → rodada 2 aprovada → botão Publicar liberado, sem recarregar a página · UI, API, worker, Postgres e git reais; agente roteirizado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- V-12a passa três vezes seguidas, para afastar instabilidade.
- Todos os itens do §24 comprovados por comando no registro.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 08.1 · Jornada V-12a: publicação bloqueada → Regressão com 1 quebra → Corrigir → rodada 2 aprovada → Publicar liberado sem recarregar. `e2e:prepare` e `test:e2e e2e/regression-cycle.spec.ts` → 3 execuções seguidas, 3 passaram, 0 puladas. Com `--repeat-each=3` em paralelo e carga ~10, as três estouraram o limite de 30 s. A tela volta para a aba do fluxo quando a sessão encerrada muda a lista, então o teste repete o clique em Publicação até valer (comportamento que já existia nas outras etapas).
- 2026-12-23 · 08.2 · Exceção condicional nas skills (suíte completa reservada para outra etapa; escopo do QA limitado pelo pedido) e verificação do `AGENTS.md` separada entre o trabalho e a Regressão. `diff -rq .agents/skills .claude/skills` → só `direct-executor`; `rg -n "full automated suite|full suite" .claude/skills` → cada exigência com a exceção na mesma linha ou no parágrafo da seção. Seguindo a `skill-creator`, a exceção é curta e condicional; sem avaliação de agentes (§22).
- 2026-12-23 · 08.3 (em aberto) · `packages/api test` → 225 arquivos, 1.395 testes; `test:integration` → 1ª execução: só `session-latency` falhou por tempo sob carga (2.047 ms para limite de 2.000 ms), passou sozinha, e a execução completa seguinte passou (422 arquivos, 1.727 testes; 5 pulados); `apps/web test` → 242 arquivos, 1.381 testes; `pnpm typecheck`, `lint` (1 aviso que já existia) e `build` (3 avisos do Turbopack) sem erros. E2E: os cinco specs passam um a um, mas o comando único falhou nas 3 tentativas (4 workers em 8 núcleos): `direct-execution-review` passou dos 30 s; na 3ª, o teste de `publication` passou e a limpeza dele teve deadlock no banco. Na 1ª, `qa-cycle` também passou dos 30 s. Nada de timeout ou workers foi alterado.
- 2026-12-23 · 08.3 (investigação do lote, a pedido) · Mesmos quatro specs, alternando o código sem a feature (worktree temporário no HEAD, banco próprio, já removidos) e o atual, 3 vezes cada: no HEAD, `direct-execution-review` falhou 3/3 e `publication` 2/3; no atual, 3/3 e 1/3; durações médias equivalentes (31,1 s × 31,2 s e 27,0 s × 25,9 s). A falha em lote já existia. Trace: sob 4 workers o `next dev` demora (até `/api/auth/get-session` leva 4 s). Corrigido o deadlock da limpeza (`e2e/fixtures/retryOnDeadlock.ts`, fora da lista; reproduzido à parte: sem retry uma transação falha com 40P01, com retry as duas concluem). Lote depois disso: 6 passaram, só `direct-execution-review` passou dos 30 s; sem deadlock. `typecheck` e `lint` da web sem erros.
- 2026-12-23 · 08.3 · Fechada por decisão da operadora, com a exceção anotada: no comando único, `direct-execution-review` passa dos 30 s (acontece igual sem a feature); passa sozinho.
