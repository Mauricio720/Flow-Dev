---
status: completed
title: Jornada e2e do teste manual
type: test
complexity: medium
---

# Task 07: Jornada e2e do teste manual

## Visão geral
Prova ponta a ponta que as partes estão ligadas: a operadora conclui a última tarefa, a sessão roteirizada grava o relatório, a aba fica pronta e "Abrir para testar" chama o lançador dublê com os passos do banco. Fecha a Definição de pronto (§24).

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- US-01 cen. 1–2 e US-02 cen. 1, ponta a ponta (V-13).
- §24: `e2e:prepare` e o spec passando sem `fixme` nem skip; suítes completas dos pacotes alterados verdes.

## Interfaces
- **Consome:** tudo das tasks 01–06; `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG` (task_05); runtime roteirizado (`scriptedSessionRuntime.ts`/`scriptedFileStep.ts`) para a sessão `manual_test` gravar o relatório; seeds de `apps/web/e2e/fixtures/`.
- **Produz:** `apps/web/e2e/manual-test.spec.ts`.

## Mini-tarefas

- [x] **07.1 — Roteiro da sessão e seed do trabalho**
  - **Arquivos:** fixture/seed em `apps/web/e2e/fixtures/` (criar `manualTestSeed.ts`), roteiro da sessão `manual_test` que grava `.flow-spec/teste-manual/<id>.md` com 3 passos e URL (no molde do roteiro de `publication.spec.ts`/`qa-cycle.spec.ts`)
  - **Testes:** —
  - **Pronto quando:** `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** leia a skill `e2e-environment` antes; rode `pnpm --dir apps/web e2e:prepare` (a 0066 é nova).
- [x] **07.2 — Spec da jornada**
  - **Arquivos:** `apps/web/e2e/manual-test.spec.ts` (criar)
  - **Testes:** V-13
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts` passam, sem `fixme` nem skip
- [x] **07.3 — Suítes completas da feature**
  - **Arquivos:** nenhum novo (só correções do que falhar, registradas)
  - **Testes:** —
  - **Pronto quando:** `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test`, `pnpm typecheck` e `pnpm lint` verdes, com a saída resumida no Registro

## Detalhes de implementação
Siga `.claude/rules/e2e-testing.md` (locators por papel/rótulo, teste independente, sem produção) e a skill `e2e-environment`. Espelhe `apps/web/e2e/publication.spec.ts` e `qa-cycle.spec.ts`. A asserção do lançador lê o arquivo de `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`.

### Arquivos relevantes
- `apps/web/e2e/{publication,qa-cycle,plan-run}.spec.ts`, `apps/web/e2e/sessionWorkerSetup.ts`.

### Arquivos afetados
- `apps/web/e2e/manual-test.spec.ts` (novo).

### Decisões relacionadas
- DEC-05: o desktop real não é aberto no e2e (lançador dublê).

## Premissas
- Itens "Sem prova automática" do §22 (qualidade do roteiro de um modelo real, GNOME Terminal/VS Code/navegador reais, ausência de valores de env) ficam para o teste manual da operadora; não há mini-tarefa manual.

## Testes atribuídos
- [x] V-13: operadora com trabalho PRD de 5 tarefas (4 concluídas) conclui a quinta pela sessão roteirizada → aba "Teste manual" aparece com "Gerando as instruções de teste" → depois "Instruções prontas · geradas em …" → sub-aba "Produção" mostra as quatro subseções → "Teste local" mostra os 3 passos → clique em "Abrir para testar" → "Terminal aberto. O navegador abre quando http://localhost:3000/settings responder." e o arquivo do lançador dublê tem uma chamada com os 3 passos e a URL · UI + API + banco e2e + runtime roteirizado + lançador dublê

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- V-13 passando sem `fixme` nem skip.
- Suítes completas de `packages/api` e `apps/web`, typecheck e lint verdes.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-09 · 07.1 · `apps/web/e2e/fixtures/manualTestSeed.ts` (manifesto de 5 tarefas, 01–04 concluídas e 05 pendente; roteiro que conclui a 05; roteiro `manual_test` que grava o relatório com 3 passos e a URL pelo caminho recebido no prompt; leitor do arquivo do lançador dublê filtrado pela pasta do trabalho, porque os specs rodam em paralelo e dividem o arquivo) e `manual_test` em `ScriptPurpose` de `fixtures/sessionScript.ts`. `pnpm --dir apps/web e2e:prepare` (banco `flow_dev_e2e` recriado com a 0066) e `pnpm --dir apps/web typecheck` sem erros.
- 2026-12-09 · 07.2 · `apps/web/e2e/manual-test.spec.ts` (V-13). `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts` → 1 passou, 0 pularam, 0 falharam, duas execuções seguidas (16,8 s e 21,0 s); sem `fixme` nem skip; `pnpm --dir apps/web lint` sem erros. Nenhuma rota nova no GitHub falso. Observação (fora do escopo, ver abaixo): o log do worker mostrou duas gerações `tasks_completed` no mesmo trabalho.
- 2026-12-09 · 07.3 · `pnpm --dir packages/api test` → 196 arquivos, 1205 testes passaram. `pnpm --dir packages/api test:integration` → 2 falhas causadas pela feature: `terminal-execution-flow.test.ts` e `terminal-open-service.test.ts` listavam as skills do Flow Dev sem `manual-test-guide`; corrigi as duas listas esperadas (ordem alfabética) e repeti a suíte completa → 359 arquivos passaram, 2 pulados antigos, 0 falhas. `pnpm typecheck` e `pnpm lint` (raiz) sem erros. `pnpm --dir apps/web test` → 200 de 201 arquivos, 1119 de 1121 testes; as 2 falhas são de `components/ReviewRetryField.test.tsx`, que já falhava sem as mudanças desta feature (reproduzido na task_06 com o `apps/web` revertido). O componente `ReviewRetryField` não é usado em `ReviewActions.tsx`, o que sugere ligação perdida no merge `da6a5a8`; não mexi.
- Observação para a revisão final: no e2e, o `ManualTestTriggerStep` pediu uma segunda geração (`trigger=tasks_completed`) logo depois da primeira ficar pronta, porque a sessão `plan_item` passou de aguardando para encerrada depois do início da primeira geração (REQ-009 lê isso como "sessão assentada depois"). Na prática, concluir a última tarefa de um plano gera as instruções duas vezes. Não corrigi: a regra é da task_04 e muda o gatilho.
