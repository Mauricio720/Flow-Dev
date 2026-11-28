---
status: completed
title: Alinhar e aplicar o gate de publicação dependente da Issue 20
type: backend
complexity: medium
---

# Task 06: Alinhar e aplicar o gate de publicação dependente da Issue 20

## Visão geral

Mantém uma única dona para o requisito de publicação. Primeiro alinha a spec #20; a implementação do gate e seus testes aguarda a existência da publicação e não pode ser declarada concluída com documentação apenas.

> Spec: [spec.md](spec.md). Dependências e ordem: [_tasks.md](_tasks.md).

<critical>
- LEIA spec.md, AGENTS.md/CLAUDE.md e regras aplicáveis antes de começar. Siga .agents/rules/code-standards.md (inclusive limite de 100 linhas de código por arquivo) e mantenha espelhos .claude quando forem alterados.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e ver passar o Pronto quando. Caminhos novos estão identificados; divida helpers/testes por responsabilidade para respeitar limites de tamanho.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Não implemente sugestões fora do escopo, não altere skills, estados/vereditos do ciclo ou publique código.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Use cenário → resultado da spec → fronteira real; asserções específicas, relógio/IDs controlados e dublês só nos runtimes externos. Não copie o resultado da implementação nem use mera ausência de exceção.
- Ao começar, mude status para in_progress aqui e no manifesto. Atualize contagem e anote comandos, resultados e desvios por mini-tarefa. completed exige todas as provas; nenhuma revisão individual é exigida.
- A revisão spec-conformance acontece uma vez na feature inteira, depois de todas as tarefas completed; se reprovada, corrigir e revisar novamente.
</critical>

## Requisitos

- REQ-021 e RN-08: DEVE exigir último ciclo Aprovada ou Ressalvas aceitas em todas as rotas, inclusive direta.
- US-03 cenário 3: DEVE bloquear com 'Publique depois de uma revisão aprovada' antes da aprovação.
- D-02: DEVE substituir a US-02 e propagar a regra pela spec #20 antes de sua decomposição/execução.

## Interfaces

- **Consome:** Contrato do último ciclo e rota efetiva; implementação da publicação da #20, disponível em `origin/main`.
- **Produz:** Spec #20 coerente com RN-08; regra publicationRules de elegibilidade e casos V-13 na entrega #20, com referência de propriedade a esta tarefa.

## Mini-tarefas

- [x] **06.1 — Sincronizar o contrato da spec de publicação**
  - **Arquivos:** `docs/specs/publicacao-com-commits-e-pr/spec.md`.
  - **Testes:** D-02: conferência documental, sem afirmar prova do gate..
  - **Pronto quando:** `rtk rg -n 'RN-08|review_not_approved|Ressalvas aceitas' docs/specs/publicacao-com-commits-e-pr/spec.md; rtk git diff --check -- docs/specs/publicacao-com-commits-e-pr/spec.md` passa.
  - **Nota:** Substituir US-02, REQ-002, resumo, prioridades/motivos, V-01, referência/abas e menções que liberam por mero turno ou direct_not_run. Registrar vínculo a esta spec e manter os demais requisitos. Prova documental automatizada; não é teste do gate. Não editar a spec #20 durante esta decomposição.

- [x] **06.2 — Gate e testes na implementação real da publicação**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationRules.ts` e `publicationRules.test.ts` (entregues pela #20); `docs/specs/publicacao-com-commits-e-pr/_tasks.md` (referência à evidência compartilhada).
  - **Testes:** V-13a, V-13b, V-13c, V-13d.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts && rtk pnpm --dir packages/api typecheck` passa.
  - **Nota:** A #20 entregou RN-08 em `origin/main`; referenciar a cobertura V-13 existente na mini-tarefa 02.1 da #20, sem duplicar código ou testes.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `docs/specs/publicacao-com-commits-e-pr/spec.md`: padrão ou restrição a consultar.
- `packages/api/src/application/services/review/reviewCycleRules.ts`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

RN-08 substitui a exceção da US-02 da spec #20; não implementar a publicação inteira nesta issue.

### Skills obrigatórias

- `.agents/skills/layered-backend/SKILL.md`.
- `.agents/skills/trpc-nextjs/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

Dependência externa resolvida: a implementação da #20 está em `origin/main` (`8f86de99f1d4504723f5acee9e262d19f1d1f1e3`), com RN-08 e evidência V-13 em `docs/specs/publicacao-com-commits-e-pr/task_02.md`.

## Testes atribuídos

- [x] V-13a: Direta sem ciclo, mesmo com turno concluído → bloqueada por review_not_approved com texto exato · regra real da publicação #20.
- [x] V-13b: Direta com último ciclo approved → liberada quando demais pré-condições permitem · regra real da publicação #20.
- [x] V-13c: Direta com último ciclo accepted → liberada; caveats ainda não aceitas → bloqueada · regra real da publicação #20.
- [x] V-13d: Revisão antiga aprovada seguida de novo ciclo reviewing/executing/failed/stopped → bloqueada; PRD/Tech Spec e prioridades comuns conservadas · regra real da publicação #20.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- D-02 aplicada sem contradições e V-13 comprovado na implementação real. Entrega #22 parcial não deve ser anunciada como feature completa enquanto 06.2 faltar.
- 06.1 exige prova documental; 06.2 exige regra real, testes e typecheck API. Ao alterar API, fechar com test e test:integration completos uma vez. Dependência #20 não satisfeita impede completed.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

### 2026-11-27 — 06.1 — Sincronizar o contrato da spec de publicação

- Atualizei a spec #20 para exigir o último ciclo aprovado em todas as rotas, removi `direct_not_run` e referenciei RN-08/task 06 como dona compartilhada do gate. A matriz V-13 agora lista V-13a–d.
- `rtk rg -n 'RN-08|review_not_approved|Ressalvas aceitas' docs/specs/publicacao-com-commits-e-pr/spec.md && rtk git diff --check -- docs/specs/publicacao-com-commits-e-pr/spec.md` — passou.

### 2026-11-27 — 06.2 — bloqueada pela Issue 20

- Não iniciei a regra nem testes órfãos: `docs/specs/publicacao-com-commits-e-pr/` contém apenas `spec.md`; `_tasks.md` e `packages/api/src/application/services/publication/publicationRules.ts` ainda não existem. A implementação V-13 permanece sob propriedade da Issue 20, conforme esta mini-tarefa.
- Estado: bloqueada por dependência externa; checkbox pendente e tarefa `in_progress` até existir a implementação real e sua evidência.

### 2026-11-28 — 06.2 — evidência compartilhada da Issue 20

- A implementação chegou a `origin/main` no commit `8f86de99f1d4504723f5acee9e262d19f1d1f1e3`. A task da Issue 20 registra a mini-tarefa 02.1 como dona dos V-13a–d e referencia esta task 06.2, sem duplicar regra ou testes.
- Conferi `publicationRules.ts` e `publicationRules.test.ts`: a regra exige ciclo mais recente `approved` ou `accepted`; os testes cobrem ausência de ciclo, approved, accepted/caveats e ciclo novo substituindo aprovação antiga. A prioridade dos bloqueios preserva os motivos comuns.
- No worktree isolado de `origin/main`, `rtk pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts && rtk pnpm --dir packages/api typecheck` — passou: 1 arquivo, 19 testes; `tsc --noEmit` sem erros.
- Evidência compartilhada: `docs/specs/publicacao-com-commits-e-pr/task_02.md`, mini-tarefa 02.1; sem módulo órfão ou teste duplicado nesta branch.

### 2026-11-28 — Integração da elegibilidade · review-006

- No tree integrado com `origin/main` (`8f86de99`), acrescentei prova no `PublicationStageLoader` real: sem ciclo, `available: false` e `review_not_approved`; com o último ciclo `approved`, `available: true`. O texto exato do bloqueio permanece coberto por `PublicationStage.test.tsx` e `publicationModel.test.ts`.
- `pnpm --dir packages/api test` → 165 arquivos, 1.065 testes passando; `pnpm --dir packages/api test:integration` com `TEST_DATABASE_URL` removida → 267 arquivos, 1.141 testes passando, 2 arquivos e 5 testes pulados conforme configuração. `pnpm run typecheck` → API e web passaram.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage.test.ts` → 1 arquivo, 6 testes passando.

### 2026-11-28 — Nome honesto da prova de elegibilidade · review-007

- Renomeei o caso para `blocks publication without a review and releases it for the latest approved cycle`: o fixture do `PublicationStageLoader` não modela rota, e a regra avaliada é o ciclo mais recente.
- Removi a linha em branco interna conforme `code-standards.md`.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage.test.ts` → 1 arquivo, 6 testes passando.
- A prova ponta a ponta da liberação após aprovação ficou em V-14a (`apps/web/e2e/direct-execution-review.spec.ts`): a UI mostra a aba e ação de publicar sem efetivar publicação.
