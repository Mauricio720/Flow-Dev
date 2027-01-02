---
status: completed
title: Regras da reconciliação
type: backend
complexity: high
---

# Task 05: Regras da reconciliação

## Visão geral
Reúne, em funções puras, as decisões que o resto da reconciliação usa: quando ela é exigida, o que do relatório do agente vale, como mostrar o antes e depois e quais decisões sobrevivem a uma proposta nova.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-014 e REQ-015 (spec §6).
- BR-02, BR-04, BR-05 e BR-06 (spec §7); P-01.
- B-08 (spec §8).
- Limites do relatório (§15): 100 KB, 60 operações e 20 observações de até 300 caracteres.

## Interfaces
- **Consome:** `Operation`, `planMapChanges`, `ReadReference`, `mapOperationSchema` (`infra/application-map/mapOperationSchema.ts`), `FsCheckoutFileReader`.
- **Produz:** `reconciliationRequired({ hasLinks, lastOpenedAt, regressionEndedAt }): boolean`; `MapReconciliationSituation = { state: "not_required" | "preparing" | "pending" | "failed" | "settled"; pendingTargets: number }` e `reconciliationSituation(input)`; `parseMapProposalReport(raw): { ok: true; report: MapProposalReport } | { ok: false; reason: string }`; `scopeProposals(input): { proposals: ScopedProposal[]; notes: string[] }`; `proposalChanges(proposal, snapshot): ProposalChange[]`; `keepsDecision({ previous, next, snapshot }): boolean`.

## Mini-tarefas

- [x] **05.1 — Exigência e situação**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/{reconciliationRules,reconciliationTypes}.ts` e `reconciliationRules.test.ts` (criar)
  - **Testes:** V-07b, V-07c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/reconciliationRules.test.ts` passa
- [x] **05.2 — Leitura do relatório**
  - **Arquivos:** `packages/api/src/infra/map-reconciliation/mapProposalReport.ts` e `.test.ts` (criar)
  - **Testes:** V-06a, V-06b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/map-reconciliation/mapProposalReport.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** reutilize `mapOperationSchema`; não crie outro esquema de operação.
- [x] **05.3 — Alcance e estado da proposta**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/{proposalScope,proposalState}.ts` e `proposalScope.test.ts` (criar)
  - **Testes:** V-06c, V-06d, V-06e, V-06f, V-06g, V-06h, V-06i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/proposalScope.test.ts` passa
  - **Nota:** os arquivos existentes chegam como entrada; a leitura da pasta fica na tarefa 06.
- [x] **05.4 — Antes e depois e decisão mantida**
  - **Arquivos:** `packages/api/src/application/services/map-reconciliation/{proposalChanges,decisionCarryOver}.ts` e `{proposalChanges,decisionCarryOver}.test.ts` (criar)
  - **Testes:** V-06j, V-08a, V-08b, V-08c, V-08d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/proposalChanges.test.ts src/application/services/map-reconciliation/decisionCarryOver.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
- `planMapChanges` já devolve mudanças com `before` e `after` e ignora o que não muda: use-o para o antes e depois e para "não altera o mapa atual".
- Compare valores pelos IDs reais dos itens, nunca pelos apelidos da sessão.

### Arquivos relevantes
- `packages/api/src/application/application-map/planMapChanges.ts` e `planMapState.ts`
- `packages/api/src/application/services/manual-test/manualTestReport.ts`: leitura de relatório com motivo

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-05 (spec §17): proposta presa à versão do código

## Premissas
- Uma proposta aceita e ainda não concluída reabre se o código mudar e ela continuar alterando o mapa: é a leitura literal de BR-06.

## Testes atribuídos
- [ ] V-07b: sem vínculo → não exigida; vínculo sem PR → exigida; PR aberto sem Regressão depois → não exigida; PR aberto e Regressão posterior → exigida · função pura
- [ ] V-07c: sem reconciliação para o código atual ou tentativa ativa → `preparing`; 3 alvos com 1 decidido → `pending` com 2; falha sem proposta → `failed`; concluída → `settled` · função pura
- [ ] V-06a: relatório com os quatro resultados e no limite (60 operações, 20 observações de 300 caracteres) → lido · função pura
- [ ] V-06b: ausente, JSON inválido, acima de 100 KB, 61 operações, 21 observações ou observação de 301 caracteres → inválido, com motivo em português · função pura
- [ ] V-06c: "Cupons" Planejado, resultado `created` e arquivos que existem → proposta de criação com esses arquivos e estado Identificado · função pura
- [ ] V-06d: um arquivo real e um inexistente → só o real, Identificado; só inexistentes → nenhum arquivo, Inferido · função pura
- [ ] V-06e: entidade planejada e não construída → "Sem mudança" e continua Planejada · função pura
- [ ] V-06f: conexão nova que sai do alvo ou chega a ele → faz parte da proposta do alvo · função pura
- [ ] V-06g: conexão entre dois alvos, citada nos dois → aparece só no alvo de origem; alvo que é conexão → só ela muda · função pura
- [ ] V-06h: mudança em item que não é alvo, entidade nova ou item restaurado → vira observação, fora da proposta · função pura
- [ ] V-06i: apelido de alvo desconhecido → observação; alvo sem entrada no relatório → sem proposta (B-08) · função pura
- [ ] V-06j: tecnologia e conexão mudadas → antes e depois de cada uma; campo repetido com o mesmo valor → não aparece · função pura
- [ ] V-08a: aceita ou "Sem mudança", e a nova proposta não altera o mapa atual → mantida; altera → reaberta · função pura
- [ ] V-08b: recusada com os mesmos valores → mantida; com um valor diferente → reaberta · função pura
- [ ] V-08c: só a explicação muda, ou as operações vêm em outra ordem → decisão mantida · função pura
- [ ] V-08d: recusada com os mesmos valores, mas apelidos diferentes → mantida · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Nenhuma destas funções acessa banco, pasta ou relógio.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 — 05.1: regras puras de exigência e situação, V-07b/V-07c. `vitest run src/application/services/map-reconciliation/reconciliationRules.test.ts` → passou (3 testes).
- 2027-01-01 — 05.2: parser e limites do relatório, com schema de operação existente. `vitest run src/infra/map-reconciliation/mapProposalReport.test.ts` → passou (2 testes); `pnpm --dir packages/api typecheck` → passou.
- 2027-01-01 — 05.3: alcance por alvo, observações, arquivos existentes e estado da proposta. `vitest run src/application/services/map-reconciliation/proposalScope.test.ts` → passou (6 testes).
- 2027-01-01 — 05.4: mudanças antes/depois e reaproveitamento de decisões. `vitest run src/application/services/map-reconciliation/proposalChanges.test.ts src/application/services/map-reconciliation/decisionCarryOver.test.ts` → passou (4 testes); `pnpm --dir packages/api typecheck` → passou.
- 2027-01-01 — 05.1: regras puras de exigência e situação, com V-07b/V-07c. `vitest run src/application/services/map-reconciliation/reconciliationRules.test.ts` → passou (3 testes).
- 2027-01-01 — 05.2: leitura e limites do JSON, reutilizando `mapOperationSchema`. `vitest run src/infra/map-reconciliation/mapProposalReport.test.ts` → passou (2 testes); `pnpm --dir packages/api typecheck` → passou.
- 2027-01-01 — 05.1: regras puras de exigência e situação, com V-07b/V-07c. `pnpm --dir packages/api exec vitest run src/application/services/map-reconciliation/reconciliationRules.test.ts` → passou (3 testes).
