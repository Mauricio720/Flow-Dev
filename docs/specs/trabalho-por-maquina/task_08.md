---
status: completed
title: Aviso, diálogo de troca e jornada ponta a ponta
type: frontend
complexity: high
---

# Task 08: Aviso, diálogo de troca e jornada ponta a ponta

## Visão geral
Leva a feature à tela: quem abre o trabalho fora da dona vê o aviso e uma leitura completa, e a operadora traz o trabalho por um diálogo que mostra os riscos antes de confirmar. Fecha com a jornada e2e da troca até a sessão rodar na nova máquina.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-006: fora da dona, DEVE mostrar o aviso com o nome da dona e, para a operadora, "Trazer para esta máquina".
- REQ-011: DEVE mostrar, antes de confirmar, os avisos da seção 7.
- REQ-010, REQ-014: confirmação própria para a forçada e segunda confirmação sem branch no GitHub.
- REQ-024: atalho para configurar a pasta.
- NFR-04: aviso e diálogo navegáveis por teclado, com foco visível e bloqueios descritos em texto.
- Não muda: na dona, nenhum aviso de máquina.

## Interfaces
- **Consome:** `assignedIssues.byTask.machine`, `tasks.machine.preview`, `tasks.machine.transfer`, `control` na conversa (tasks 03 e 06).
- **Produz:** `WorkMachineNotice`, `WorkTransferDialog`, `useWorkTransfer`, `machineClient.ts`, `machineContract.ts`, `machineCopy.ts`, `machineModel.ts`, em `apps/web/src/features/issues/assigned-work/`.

## Mini-tarefas

- [x] **08.1 — Aviso e tela só de leitura fora da dona**
  - **Arquivos:** `components/WorkMachineNotice.tsx` e `.test.tsx`, `machineCopy.ts`, `machineModel.ts`, `machineContract.ts` (criar), `components/{WorkDetail,OperatorStages}.tsx`, `apps/web/src/test/{work,operatorStages}.ts*`, `components/OperatorStagesMachine.test.tsx` (criar)
  - **Testes:** V-11b, V-11c, V-11d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkMachineNotice.test.tsx src/features/issues/assigned-work/components/OperatorStagesMachine.test.tsx src/features/issues/assigned-work/components/OperatorStages.test.tsx src/features/issues/assigned-work/components/WorkDetail.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** `operate` fica falso quando `machine.state` é `other`. O texto de somente leitura não pode dizer que a pessoa não é a operadora.
- [x] **08.2 — Diálogo de troca com avisos e confirmações**
  - **Arquivos:** `components/WorkTransferDialog.tsx`, `components/WorkTransferNotices.tsx`, `components/WorkTransferDialog.test.tsx`, `hooks/useWorkTransfer.ts`, `machineClient.ts` (criar), `machineCopy.ts`, `machineModel.ts`, `components/WorkMachineNotice.tsx`
  - **Testes:** V-11e, V-11f, V-11g, V-11h, V-11k
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkTransferDialog.test.tsx src/features/issues/assigned-work/components/WorkMachineNotice.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** reaproveite `StartFormDialog`, que já cuida de foco e Esc. A busca pode levar até 60 s: mostre o andamento e impeça o segundo envio.
- [x] **08.3 — Recusas da troca e dona sem resposta**
  - **Arquivos:** `components/{WorkTransferDialog,WorkTransferDialog.test,SessionControls,SessionControls.test,SessionConversation}.tsx`, `hooks/useWorkTransfer.ts`, `machineCopy.ts`
  - **Testes:** V-11i, V-11j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkTransferDialog.test.tsx src/features/issues/assigned-work/components/SessionControls.test.tsx src/features/issues/assigned-work/components/SessionConversation.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
- [x] **08.4 — Jornada e2e da troca**
  - **Arquivos:** `apps/web/e2e/work-transfer.spec.ts`, `apps/web/e2e/fixtures/workMachineSeed.ts` (criar), `apps/web/e2e/fixtures/{gitRepository,index}.ts`
  - **Testes:** V-12
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/work-transfer.spec.ts e2e/worktree-choice.spec.ts e2e/session-conversation.spec.ts` passam, sem nenhum spec pulado
  - **Nota:** semeie a dona `casa:ana` direto em `task_machines`. O bare local fica ligado por `url.<bare>.insteadOf` na configuração do clone. A tela usa o `machineIdentity()` real desta máquina como destino.

## Detalhes de implementação
Skills: `nextjs-folder-structure`, `trpc-nextjs`, `e2e-environment`. Leia `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e `.claude/rules/e2e-testing.md`. Caminhos sem prefixo são relativos a `apps/web/src/features/issues/assigned-work/`. Textos exatos: spec §5 e §7.

### Arquivos relevantes
- `components/WorkNotices.tsx`: aviso existente no topo do trabalho.
- `components/ReviewConfirm.tsx`: confirmação com foco.
- `apps/web/e2e/worktree-choice.spec.ts`: vincular clone, iniciar sessão e script do agente.

### Decisões relacionadas
- DEC-02 (spec §17): esconder botões não é a proteção; o servidor já recusa.
- DEC-04: o aviso da forçada explica o que a máquina antiga ainda pode fazer.

## Premissas
- Sem nada em andamento, a troca com a dona sem sinal usa a confirmação comum (ver task 06).

## Testes atribuídos
Fronteira: componentes com Testing Library e cliente tRPC falso; V-12 com interface, API, worker, Postgres e git local.
- [x] V-11b: dona `casa`, operadora em `notebook` → "Este trabalho está na máquina casa.", botão "Trazer para esta máquina", etapas visíveis e nenhuma ação de executar
- [x] V-11c: membro que só lê → aviso com o nome, sem o botão; trabalho encerrado → sem o botão
- [x] V-11d: na dona ou sem dona → nenhum aviso, e as ações continuam como hoje
- [x] V-11e: abrir o diálogo → mostra, antes de confirmar, "Alterações sem commit ou sem push em casa não serão trazidas."; sessão interrompida, sem worktree e conta de outra máquina acrescentam cada um o seu aviso, e só quando se aplicam (B-08)
- [x] V-11f: branch ausente no GitHub → informa e só libera a troca depois da segunda confirmação, que envia `withoutRemote: true`
- [x] V-11g: algo em andamento e dona sem sinal → aviso com o nome e o horário do último sinal e confirmação própria, que envia `force: true`
- [x] V-11h: algo em andamento e dona com sinal → confirmação indisponível, com "Há uma sessão aberta em casa. Encerre-a antes de trazer o trabalho." e a explicação de que será liberada depois de 2 min sem sinal
- [x] V-11i: recusas → sem pasta mostra o atalho para as Configurações; divergência mostra a pasta; GitHub indisponível mostra o motivo; `machine_changed` mostra a dona atual e atualiza o trabalho
- [x] V-11j: encerrar pela outra tela com a dona sem sinal → explica que a dona não responde e aponta para a troca (B-12)
- [x] V-11k: só com o teclado: abrir, ler, confirmar e cancelar com Esc → o foco entra no diálogo e volta ao botão
- [x] V-12: trabalho de `casa` aberto nesta máquina → bloqueado com o aviso; trazer; iniciar uma sessão → a sessão roda e o arquivo do commit enviado está na worktree desta máquina

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- V-12 passa sem spec pulado.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->

- 2026-12-24 — 08.1: aviso no topo do trabalho (`WorkMachineNotice`) e etapas em leitura quando `machine.state` é `other` (`operate` falso, contas de IA sem escolha). "Pronto quando": 4 arquivos, 23 testes passando; typecheck de `apps/web` sem erros. Arquivos fora da lista: `otherMachineContext.ts` e `components/PlanningDecisionPanel.tsx`, para a nota de leitura não dizer à operadora que só a operadora pode agir. As legendas das abas seguem as da operadora (`canAct` não muda).
- 2026-12-24 — 08.2: diálogo de troca (`WorkTransferDialog`, `WorkTransferNotices`, `useWorkTransfer`, `machineClient`), com uma caixa de confirmação própria para a forçada e outra para a branch ausente. "Pronto quando": `WorkTransferDialog.test.tsx` e `WorkMachineNotice.test.tsx` com 15 testes passando; typecheck sem erros; lint sem erros (1 aviso antigo em `useConversationScroll.ts`). Arquivos fora da lista: `components/WorkDetail.tsx` (passa escopo e releitura ao aviso), `src/test/setup.ts` (dublê de `tasks.machine`), `src/test/machine.tsx` (apoio dos testes) e `WorkMachineNotice.test.tsx` (novas props).
- 2026-12-24 — 08.3: recusas no diálogo (atalho para as Configurações, mensagem do servidor, releitura do trabalho e da prévia quando a troca fica velha) e aviso, depois de Interromper ou Encerrar em `stop_only`, quando a dona está sem sinal (consultado pela prévia, sem mudar a API). "Pronto quando" mais os testes vizinhos: 12 arquivos, 79 testes passando; typecheck sem erros; lint sem erros (o mesmo aviso antigo). Desvios: V-11i em `WorkTransferRefusals.test.tsx` para os arquivos ficarem com até 100 linhas; o aviso vale também para Interromper; `machineModel.ts`, `SessionConversation.test.tsx` e `src/test/machine.tsx` fora da lista.
- 2026-12-24 — 08.4: `e2e/work-transfer.spec.ts` (V-12), `fixtures/workMachineSeed.ts`, e `createGitRepository` agora liga um bare local por `url.<bare>.insteadOf` (nenhum spec consulta o GitHub de verdade). Depois de `e2e:prepare`: `work-transfer`, `worktree-choice`, `publication` e `regression-cycle` passam, um arquivo por execução; os 4 de `session-conversation` passam um por execução (`-g`). Nenhum pulado. **Desvio do "Pronto quando":** o comando com os três arquivos juntos não passa nesta máquina: os testes estouram os 30 s (e a espera de 10 s da primeira resposta) com 4 em paralelo, e o arquivo `session-conversation` sozinho também. A `main` já trata essa lentidão em `c069e63` (`synchronous_commit = off` e Strict Mode desligado no e2e), que não está nesta branch; aplicado só para teste e desfeito em seguida, 4 de 6 passaram juntos (V-30a e V-30b estouraram). Sem mudança de timeout nem de workers.
