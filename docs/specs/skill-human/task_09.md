---
status: completed
title: Documentação e jornada ponta a ponta
type: test
complexity: medium
---

# Task 09: Documentação e jornada ponta a ponta

## Visão geral
Atualiza os documentos do produto, prepara a jornada que liga todas as partes e roda, uma única vez, os e2e da feature. É a última tarefa: a suíte completa fica para a etapa de Regressão.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- US-01, US-02, US-03 e US-05 de ponta a ponta, em uma jornada.
- §13: `PRODUCT.md` descreve o menu e `DESIGN.md`, os blocos.
- §22: a jornada usa um serviço de agentes de teste ligado à CLI falsa.
- §24: `pnpm build`, porque há rotas novas; spec corrigida no que mudou.

## Interfaces
- **Consome:** `createComprehensionWorkerPool` (06); CLI falsa com `fake-scenario.json` (04); telas do menu (08).
- **Produz:** `apps/web/e2e/skill-human.spec.ts` e o serviço de teste `packages/api/test/e2e/comprehensionWorker.ts`.

## Mini-tarefas

- [x] **09.1 — PRODUCT, DESIGN e spec**
  - **Arquivos:** `apps/web/PRODUCT.md`, `apps/web/DESIGN.md`, `docs/specs/skill-human/spec.md`
  - **Testes:** nenhum; é texto
  - **Pronto quando:** `grep -n "Skill Human" apps/web/PRODUCT.md apps/web/DESIGN.md` mostra o menu, os limites e os blocos, e a spec traz no Histórico as premissas aceitas de `_tasks.md`
- [x] **09.2 — Jornada escrita, com o serviço de agentes de teste**
  - **Arquivos:** `packages/api/test/e2e/comprehensionWorker.ts`, `apps/web/e2e/fixtures/comprehensionWorker.ts`, `apps/web/e2e/fixtures/skillHumanScripts.ts`, `apps/web/e2e/skill-human.spec.ts` (criar)
  - **Testes:** escreve V-13a; a execução é a 09.3
  - **Pronto quando:** `pnpm --dir apps/web exec playwright test --list skill-human.spec.ts` lista a jornada; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint` e `pnpm build` sem erros
- [x] **09.3 — Rodada única dos e2e da feature**
  - **Arquivos:** só os que uma falha exigir
  - **Testes:** V-13a
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e, depois, `pnpm --dir apps/web test:e2e skill-human.spec.ts project-agents.spec.ts project-context.spec.ts` passam, sem spec pulado
  - **Nota:** rode sem outros testes, typecheck ou lint ao mesmo tempo. Se um falhar, repita só ele, uma vez; se passar, registre como instável. Se falhar de novo, leia o `error-context.md` antes de mudar algo.

## Detalhes de implementação
Skills: `e2e-environment`; rule `.agents/rules/e2e-testing.md`.

- **Por que estes três arquivos:** a jornada nova; `project-agents`, porque Configurações ganha um agente; `project-context`, porque o menu do projeto e o retorno do login mudam.
- **Serviço de teste só com os laços do Skill Human:** a preparação global dos e2e não sobe o `tasksWorker`, e outros specs semeiam pedidos de Issue Author e de Planejamento. Um `tasksWorker` completo os executaria. `comprehensionWorker.ts` chama `createComprehensionWorkerPool`, com `claudeBin` e `codexBin` apontando para a CLI falsa.
- **Onde sobe:** no `beforeAll` do próprio spec, com `e2eServerEnvironment(baseURL)` e um `HOME` temporário com `.codex/auth.json` e `fake-scenario.json`. No `afterAll`, encerre o grupo de processos, como em `sessionWorkerSetup.ts`.
- **Pasta do projeto:** `createGitRepository` e o vínculo em `project_local_checkouts`, como em `qaCycleSeed.ts`. Não precisa de commit: a lista inclui arquivos novos.
- **Imagem:** `solidPng`, de `fixtures/pngImage.ts`.
- **A jornada não testa variações:** elas já estão nos testes de componente e de serviço.

### Arquivos relevantes
- `apps/web/e2e/fixtures/serverEnvironment.ts`, `gitRepository.ts`, `seed.ts`.
- `packages/api/test/e2e/prepareE2eEnvironment.ts`.

### Arquivos afetados
- `apps/web/PRODUCT.md`, `apps/web/DESIGN.md`, `docs/specs/skill-human/spec.md`.

### Decisões relacionadas
- DEC-05 e DEC-08 (§17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-13a: membro com pasta configurada abre o menu, gera uma skill, espera a experiência sem recarregar, muda uma condição e vê a consequência, abre "Ver na fonte" com o trecho destacado e vê a ilustração com a legenda · interface + API + worker + Postgres; CLI falsa

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Os três arquivos de e2e passaram na mesma rodada, ou cada falha está classificada no registro com a evidência.
- Nenhuma suíte completa foi rodada: isso é da etapa de Regressão.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-24 · 09.1 · `PRODUCT.md`, `DESIGN.md`, §18 e Histórico da spec · `grep -n "Skill Human" apps/web/PRODUCT.md apps/web/DESIGN.md`: mostra menu, limites e blocos · sem desvio
- 2026-12-24 · 09.2 · jornada V-13a, serviço de agentes de teste e roteiros da CLI falsa · `playwright test --list skill-human.spec.ts`: 1 teste; typecheck da API e do web sem erros; lint 0 erros (1 aviso anterior); `pnpm build` passa · desvios: `warmUpServer.ts` aquece as rotas novas; o build avisa "Dynamic filesystem access" em `fsGuideFolderReader.ts` (mesmo aviso que `agentInstructions.ts` já dava), sem erro
- 2026-12-24 · 09.3 · rodada única dos e2e · `e2e:prepare` e `test:e2e skill-human.spec.ts project-agents.spec.ts project-context.spec.ts`: 5 passaram, 2 falharam, 0 pulados; V-13a passou · falharam por `toHaveURL` dois testes E2E-002 de `project-context.spec.ts` (linhas 3 e 45) e, repetidos só eles, passaram (2/2): registrados como instáveis · sem alteração de código
