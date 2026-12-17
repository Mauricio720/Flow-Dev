---
status: completed
title: Regras puras da revisão da execução
type: backend
complexity: medium
---

# Task 02: Regras puras da revisão da execução

## Visão geral
Funções puras do laço: transições de estado e veredito (§7.1, §7.2), leitura do bloco e do relatório (§7.3) e textos das mensagens às sessões (§7.4). São o oráculo que o passo do worker (task 04) e o serviço de decisões (task 05) usam. Não depende do banco e pode rodar em paralelo com a task 01.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §7.1: transições permitidas; "aprovada" e "aceita" são finais.
- §7.2: veredito pelas contagens (bloqueado > pendente > aprovado); se a linha `veredito:` contradiz as contagens, valem as contagens (DEC-03).
- §7.3 / REQ-008 / REQ-009: cerca `flow-dev-revisao-da-execucao`, linha `arquivo: <caminho>`; caminho `docs/specs/<pasta>/revisao.md` na pasta do `criterios.md` aprovado.
- §7.4: pedido de revisão (rodada 1 e 2+), pedido de correção (com e sem "Orientação da operadora"), motivo de recusa com os cinco motivos.
- REQ-010, REQ-011, REQ-012: o efeito de cada veredito (próximo estado e ação: encerrar, corrigir, bloquear) sai de uma função pura.

## Interfaces
- **Consome:** `ExecutionReviewState`, `ExecutionReviewVerdict` (task 01; se a 01 ainda não terminou, declare os tipos aqui e a 01 importa daqui — registre a escolha).
- **Produz** (`packages/api/src/application/services/execution-review/`):
  - `executionReviewRules.ts`: `canTransition(from, to): boolean`, `verdictFromCounts({ fulfilled, pending, blocked }): ExecutionReviewVerdict`, `nextStepForVerdict(verdict): { state: ExecutionReviewState; action: "close" | "fix" | "block" }`;
  - `executionReviewBlock.ts`: `parseExecutionReviewBlock(text): { path: string } | null`, `validateReportPath(path, criteriaPath): RefusalReason | null`;
  - `executionReviewReport.ts`: `readExecutionReviewReport(markdown): { counts; verdict; blockedReasons: { id: string; reason: string }[] } | { refusal: "unreadable_verdict" }`;
  - `executionReviewPrompts.ts`: `reviewRequestPrompt({ criteriaPath, criteriaVersion, criteriaContent, round, reportPath })`, `fixRequestPrompt({ round, reportPath, guidance? })`, `refusalPrompt(reason)`;
  - `RefusalReason = "block_format" | "path_outside" | "missing_file" | "repeated_version" | "unreadable_verdict"`.

## Mini-tarefas

- [x] **02.1 — Transições e veredito**
  - **Arquivos:** `packages/api/src/application/services/execution-review/executionReviewRules.ts` (criar), `executionReviewRules.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/execution-review/executionReviewRules.test.ts` passa
- [x] **02.2 — Bloco e relatório**
  - **Arquivos:** `executionReviewBlock.ts` (criar), `executionReviewReport.ts` (criar), `executionReviewBlock.test.ts` (criar), `executionReviewReport.test.ts` (criar), na mesma pasta
  - **Testes:** V-02a, V-02b, V-02e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/execution-review/` passa
  - **Nota:** espelhe `criteriaBlock.ts` (cerca + `arquivo:`).
- [x] **02.3 — Mensagens às sessões**
  - **Arquivos:** `executionReviewPrompts.ts` (criar), `executionReviewPrompts.test.ts` (criar), na mesma pasta
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/execution-review/` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** textos em pt-BR, constantes nomeadas; espelhe `criteriaPromptCopy.ts`.

## Detalhes de implementação
Skill: `layered-backend` (regras puras em `application/services`). Sem dublês: entradas literais, saídas literais tiradas de §7.

### Arquivos relevantes
- `packages/api/src/application/services/terminal/criteriaBlock.ts` e `criteriaPromptCopy.ts`: molde do bloco e dos textos.
- `packages/api/src/application/services/tasks/criteriaRules.ts`: molde de regras de estado.

### Arquivos afetados
- Só arquivos novos em `packages/api/src/application/services/execution-review/`.

### Decisões relacionadas
- DEC-03 (§17): o veredito é recalculado das linhas; a IA não aprova com pendências.

## Premissas
- Formato da tabela do relatório: uma linha por critério com `CA-NN | cumprido|pendente|bloqueado | evidência ou motivo`. A spec fixa os três valores e a linha `veredito:`, mas não o layout exato; defina-o no prompt (02.3) e no leitor (02.2) com o mesmo texto e registre aqui.

## Testes atribuídos
- [x] V-01a: cada transição de §7.1 (nova→implementing; implementing/fixing→reviewing; reviewing→approved/fixing/blocked; blocked→fixing/accepted) → `true`
- [x] V-01b: transições fora da tabela (approved→qualquer; accepted→qualquer; implementing→approved; blocked→reviewing; reviewing→accepted) → `false`
- [x] V-01c: contagens {4,0,0} → approved; {2,2,0} → pending; {2,1,1} → blocked; `nextStepForVerdict`: approved→close, pending→fixing/fix, blocked→blocked/block (REQ-010–012; sem limite de rodada: pending na rodada 50 ainda → fix)
- [x] V-01d: relatório com `veredito: aprovada` e uma linha `pendente` → veredito `pending`
- [x] V-02a: mensagem terminando com a cerca `flow-dev-revisao-da-execucao` e `arquivo: docs/specs/login-sem-senha/revisao.md`, critérios em `docs/specs/login-sem-senha/criterios.md` → aceito com o caminho
- [x] V-02b: `arquivo:` em `docs/specs/outra/revisao.md` → `path_outside`; cerca sem `arquivo:` → `block_format`; texto sem cerca → `null`
- [x] V-02e: relatório sem nenhuma linha de critério legível → `unreadable_verdict`; linha bloqueada com motivo → `blockedReasons` = [{ id: "CA-04", reason: "o ambiente não tem a variável SMTP_HOST" }]
- [x] V-03a: pedido de revisão rodada 1 → contém o caminho e a versão dos critérios, o conteúdo anexado, "não confira regras do projeto", "não corrija", "não altere os critérios" e o formato do bloco; não contém "Confira as correções da rodada anterior"
- [x] V-03b: rodada 2 → contém "Confira as correções da rodada anterior em `<revisao.md>`"
- [x] V-03c: correção sem orientação → cita a rodada N e o `revisao.md`, manda não alterar critérios nem relatório e rodar as verificações; não contém "Orientação da operadora"
- [x] V-03d: correção com orientação "use o dublê de e-mail dos testes" → o texto vem antes, sob "Orientação da operadora"
- [x] V-03e: `refusalPrompt("missing_file")` → "O relatório não foi aceito: <motivo legível>. Corrija e termine a mensagem com o bloco de novo."; os cinco motivos têm texto distinto

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Typecheck e lint do pacote sem erros; funções ≤ 30 linhas, arquivos ≤ 100 linhas.

## Registro de execução

- 2026-12-16 — tipos de estado e veredito vêm de `application/database/dao/executionReviewDao.ts` (task 01 já terminada); `RefusalReason` fica em `executionReviewBlock.ts`.
- Premissa do layout do relatório (definida aqui, igual no prompt e no leitor): linha `veredito: aprovada|pendente|bloqueada` mais uma tabela `| Critério | Situação | Evidência ou motivo |` com uma linha `| CA-NN | cumprido|pendente|bloqueado | evidência ou motivo |` por critério. Sem linhas legíveis, ou sem a linha `veredito:` (ou com valor desconhecido), o relatório é recusado com `unreadable_verdict`; com as duas, as contagens decidem o veredito (DEC-03).
- Desvio de assinatura: `parseExecutionReviewBlock(text)` devolve `{ text, block }` com `block: { valid: true; path } | { valid: false } | null` (molde de `criteriaBlock.ts`), para separar "sem cerca" (`null`) de "cerca com formato errado" (`block_format`). Funções extras: `reportPathFor(criteriaPath)` e `isFinalState`.
- V-01d (veredito `aprovada` declarado com linha pendente) é provado em `executionReviewReport.test.ts`, porque depende do leitor do relatório.
- 02.1: `vitest run src/application/services/execution-review/executionReviewRules.test.ts` → 4 passaram. 02.2: `vitest run src/application/services/execution-review/` → 11 passaram. 02.3: mesma pasta → 16 passaram; `pnpm --dir packages/api typecheck` sem erros; maior arquivo novo com 52 linhas.
