---
status: completed
title: Regras, relatório e prompt da publicação
type: backend
complexity: medium
---

# Task 02: Regras, relatório e prompt da publicação

## Visão geral
Implementa, como funções puras, as regras da publicação: elegibilidade e motivo de maior prioridade, defaults e referência à Issue, validação de forma da base, o parser do relatório com os motivos de §7.3 e o prompt da sessão `publish`. Isola o que mais pode dar errado em testes rápidos, sem banco nem git.

<critical>
- LEIA a spec (§6, §7, §15) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001 e REQ-002 (com a RN-08 da spec `revisao-na-execucao-direta`): em qualquer rota, DEVE liberar só com o último ciclo de revisão `approved` ou `accepted`.
- REQ-003: DEVE ficar indisponível com sessão do trabalho abrindo, rodando, sem confirmação ou com pergunta pendente, com publicação `publishing` ou com o trabalho encerrado.
- REQ-004: ordem dos motivos: `no_issue` (premissa) → `work_closed` → `publishing` → `session_busy` → `review_not_approved`.
- REQ-020: Publicar de novo segue a mesma regra (a existência de publicação aberta não libera nem bloqueia).
- REQ-005: escolha da última publicação; sem publicação, Claude Code · Opus · Máximo.
- REQ-007 e §7.4: base vazia, com mais de 255 caracteres ou igual à branch publicada é recusada com a mensagem do campo. (A checagem `git check-ref-format --branch` é da task 03.)
- REQ-008: `refs` quando o último ciclo foi `partial`; `closes` nos demais casos. Textos "Fecha a Issue #N" e "Mantém a Issue #N aberta".
- REQ-015 a REQ-018 e §7.3: parser do relatório (formato da Fase 6 da skill: linhas `status:`, `url:`, `reason:` e seções `## Commits` e `## Left out`), aceitando espaços e caixa.
- REQ-016: só vale URL `https://github.com/<dono>/<repo>/pull/<número>` do repositório do projeto.
- §7.4: relatório guardado até 16 KB, cortado com marcador; motivo até 500 caracteres.
- §15 (prompt) e §9: só o prompt de publicação pede commit, push e PR; os prompts de rota, tarefas, plano e revisão continuam com "Não faça commit, push nem PR sem eu pedir".

## Interfaces
- **Consome:** `ReviewCycleState` e `partial` do ciclo (`application/services/review/reviewCycleTypes.ts`, `reviewCycleView.ts`); estados de sessão de `terminalSessionStatus.ts`; `AgentChoice`; corte do snapshot da Issue usado pelo prompt de rota (`application/services/terminal/terminalPromptBuilder.ts`).
- **Produz** (em `packages/api/src/application/services/publication/`):
  - `publicationRules.ts`: `type PublicationBlockReason = "work_closed" | "publishing" | "session_busy" | "review_not_approved" | "no_issue"`; `publicationBlockReason(input: EligibilityInput): PublicationBlockReason | null`, com `EligibilityInput = { hasIssue: boolean; workClosed: boolean; publishing: boolean; sessionBusy: boolean; latestCycle: { state: ReviewCycleState; partial: boolean } | null }`; `isSessionBusy(status)`;
  - `publicationDefaults.ts`: `DEFAULT_PUBLICATION_CHOICE`, `defaultChoice(latest: AgentChoice | null)`, `issueReference(latestCycle)`, `publicationBranch(issueNumber)` (`flow/issue-<N>`);
  - `publicationBaseRules.ts`: `baseBranchProblem(input: { baseBranch: string; branch: string }): string | null` com as mensagens do campo;
  - `publicationReport.ts`: `parsePublicationReport(input: { text: string | null; repository: { owner: string; name: string } }): PublicationOutcome`, com `PublicationOutcome = { state: "opened" | "blocked"; prUrl: string | null; reason: string | null; commits: string[]; leftOut: string[]; report: string | null }`, e as constantes de motivo de §7.3 (`NO_REPORT_REASON`, `MALFORMED_REPORT_REASON`, `INVALID_URL_REASON`, `SESSION_ENDED_REASON`, `launchFailedReason(detail)`);
  - `publicationPrompt.ts`: `publicationPrompt(input: { issue: { number: number; title: string; body: string }; folder: string; branch: string; baseBranch: string; reference: IssueReference; reportPath: string }): string` e `publicationReportPath(publicationId)` (`.flow-spec/publicacao/<id>.md`).

## Mini-tarefas

- [x] **02.1 — Elegibilidade e motivo de maior prioridade**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationRules.ts` (criar), `packages/api/src/application/services/publication/publicationRules.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-01g, V-01h, V-13a, V-13b, V-13c, V-13d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` passa
  - **Nota:** este arquivo é a evidência que a task 06.2 da spec `revisao-na-execucao-direta` referencia. Não existe `direct_not_run`.
- [x] **02.2 — Defaults, referência à Issue e forma da base**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationDefaults.ts` (criar), `packages/api/src/application/services/publication/publicationBaseRules.ts` (criar), `packages/api/src/application/services/publication/publicationDefaults.test.ts` (criar)
  - **Testes:** V-02a, V-02c, V-02d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationDefaults.test.ts` passa
- [x] **02.3 — Parser do relatório e motivos de §7.3**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationReport.ts` (criar), `packages/api/src/application/services/publication/publicationReasons.ts` (criar), `packages/api/src/application/services/publication/publicationReport.test.ts` (criar)
  - **Testes:** V-05a, V-05f, V-06a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationReport.test.ts` passa
- [x] **02.4 — Prompt da publicação e prompts antigos inalterados**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationPrompt.ts` (criar), `packages/api/src/application/services/publication/publicationPrompt.test.ts` (criar), `packages/api/src/application/services/terminal/terminalPromptBuilder.test.ts` (só se faltar asserção da frase)
  - **Testes:** V-03d, V-11a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationPrompt.test.ts src/application/services/terminal/terminalPromptBuilder.test.ts src/application/services/review/reviewPrompts.test.ts src/application/services/terminal/taskPlanPrompts.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Espelhe `application/services/review/reviewCycleRules.ts` (regra pura e seus testes) e `reviewPrompts.ts` (prompt montado por linhas com constantes). Reaproveite o corte do snapshot da Issue do prompt de rota em vez de reimplementar.

### Arquivos relevantes
- `packages/api/src/application/services/review/reviewCycleRules.ts` e `.test.ts`: padrão de regra pura.
- `packages/api/src/application/services/review/reviewPrompts.ts` e `reviewCopy.ts`: padrão de prompt e constantes de texto.
- `packages/api/src/application/services/terminal/terminalPromptCopy.ts`: frase "Não faça commit, push nem PR sem eu pedir".
- `packages/api/resources/pull-request/flow-pull-request/SKILL.md`: formato do relatório (Fase 6).

### Arquivos afetados
- Só arquivos novos em `application/services/publication/` (mais o teste de prompt de rota, se faltar a asserção).

### Decisões relacionadas
- DEC-03 (spec §17): o caminho do relatório leva o ID da publicação.
- D-02/RN-08 da spec `revisao-na-execucao-direta`: a rota direta usa a mesma regra de revisão.

## Premissas
- `no_issue` vem antes de todos os outros motivos (a spec não o ordena no REQ-004).
- "Ciclo parcial" = `partial = true` no último ciclo (`task_review_cycles.partial`).

## Testes atribuídos
- [ ] V-01a: rota PRD, último ciclo `approved`, sem sessão ocupada → `null` (liberada) · regra pura.
- [ ] V-01b: rota Tech Spec, último ciclo `accepted` → `null` · regra pura.
- [ ] V-01c: último ciclo `stopped`, `failed`, `reviewing`, `executing` ou `caveats`, e sem ciclo → `review_not_approved` · regra pura.
- [ ] V-01d: ciclo `approved` e sessão do trabalho `opening`, `running`, sem confirmação ou com pergunta pendente → `session_busy`; sessão `waiting`, `interrupted` ou `ended` → `null` · regra pura.
- [ ] V-01e: ciclo `approved` e publicação `publishing` → `publishing` · regra pura.
- [ ] V-01f: trabalho encerrado + publicação em andamento + sessão ocupada + ciclo `stopped` → `work_closed`; sem encerramento → `publishing`; sem publicação → `session_busy` (ordem do REQ-004) · regra pura.
- [ ] V-01g: trabalho já Publicado e novo ciclo `reviewing` → `review_not_approved` (US-05 cen. 2) · regra pura.
- [ ] V-01h: trabalho sem Issue → `no_issue`, mesmo com os demais motivos presentes · regra pura.
- [ ] V-13a: rota direta, sem ciclo, sessão direta com turno concluído (`waiting`) → `review_not_approved` · regra pura.
- [ ] V-13b: rota direta, último ciclo `approved` → `null` · regra pura.
- [ ] V-13c: rota direta, último ciclo `caveats` → `review_not_approved`; o mesmo ciclo `accepted` → `null` · regra pura.
- [ ] V-13d: ciclo antigo `approved` seguido de ciclo novo `reviewing`, `executing`, `failed` ou `stopped` (só o último é passado) → `review_not_approved` · regra pura.
- [ ] V-02a: sem publicação anterior → Claude Code · Opus · Máximo; com a última publicação em Codex · `gpt-5` · `high` → essa escolha · regra pura.
- [ ] V-02c: último ciclo `partial = true` → `refs` e "Mantém a Issue #42 aberta"; `partial = false` → `closes` e "Fecha a Issue #42" · regra pura.
- [ ] V-02d: base `""`, base com 256 caracteres e base igual a `flow/issue-42` → mensagem do campo (não nula); `development` → `null` · regra pura.
- [ ] V-05a: relatório `status: OPENED` + `url: https://github.com/acme/app/pull/57` + `## Commits` com 2 itens + `## Left out` com 1 → `opened`, URL, listas exatas; `Status:  opened ` (caixa e espaços) → `opened`; `OPENED` sem URL ou com `https://github.com/outro/app/pull/57` → `blocked` com "O relatório trouxe um link de PR inválido." · regra pura.
- [ ] V-05f: relatório com 20 KB → `report` com 16 KB mais o marcador de corte; `reason` com 800 caracteres → 500 · regra pura.
- [ ] V-06a: `status: BLOCKED` + `reason: gh auth status falhou; rode gh auth login` + 1 commit → `blocked` com esse motivo e o commit; `BLOCKED` sem `reason` ou `status: TALVEZ` → "O relatório de publicação veio fora do formato."; texto `null` → "A sessão terminou sem relatório de publicação." · regra pura.
- [ ] V-03d: Issue #42 com pasta, base `development` e `closes` → prompt começa com `/flow-dev:flow-pull-request Publique o trabalho da Issue #42.` e contém `Pasta:`, `Branch: flow/issue-42`, `Base do PR: development`, `Referência: Closes #42` e `Relatório: .flow-spec/publicacao/<id>.md`, sem "A revisão foi parcial"; com `refs` → `Referência: Refs #42` e "A revisão foi parcial" · regra pura.
- [ ] V-11a: prompts de rota, geração de tarefas, item de plano e revisão continuam contendo "Não faça commit, push nem PR sem eu pedir" · testes de prompt existentes.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api test` passa uma vez no fim da tarefa.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 02.1: `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` → passou (1 arquivo, 19 testes).
- 02.2: `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationDefaults.test.ts` → passou (1 arquivo, 4 testes).
- 02.3: `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationReport.test.ts` → passou (1 arquivo, 3 testes).
- 02.4: `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationPrompt.test.ts src/application/services/terminal/terminalPromptBuilder.test.ts src/application/services/review/reviewPrompts.test.ts src/application/services/terminal/taskPlanPrompts.test.ts` → passou (4 arquivos, 31 testes); `pnpm --dir packages/api typecheck` → passou.
- 02.4 ampliou `packages/api/src/application/services/terminal/terminalPromptBuilder.ts` para exportar o helper de corte já usado pelo prompt de rota, reutilizado no prompt de publicação conforme a nota desta mini-tarefa.
- Fechamento: `pnpm --dir packages/api test` → passou (162 arquivos, 1.020 testes); `pnpm lint` → passou; `pnpm --dir packages/api typecheck` → passou.
