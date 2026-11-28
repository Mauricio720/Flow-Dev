---
status: completed
title: Provar a jornada direta pela interface com runtime roteirizado
type: test
complexity: medium
---

# Task 07: Provar a jornada direta pela interface com runtime roteirizado

## Visão geral

Entrega uma jornada Playwright que atravessa UI, API, Postgres e worker reais. Reutiliza ambiente isolado e substitui apenas o agente, para provar que as fatias estão conectadas.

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

- US-01 + US-03 ponta a ponta (§23/V-14): DEVE percorrer critérios → aprovação → implementação → revisão Aprovada.
- §22: DEVE manter banco, serviços, captura e fila reais, substituindo apenas runtimes; não usar contas reais.
- §24: DEVE registrar gates proporcionais, sem skip/fixme, após e2e:prepare.

## Interfaces

- **Consome:** Fluxos implementados nas tasks 01–05; e2e-environment; seed.operator, workSeed.approvedWork, sessionScript e worker roteirizado.
- **Produz:** apps/web/e2e/direct-execution-review.spec.ts e roteiro com arquivo de critérios, espera de aprovação, turno de implementação e relatório/etapa aprovada.

## Mini-tarefas

- [x] **07.1 — Jornada critérios aprovados até revisão Aprovada**
  - **Arquivos:** `apps/web/e2e/direct-execution-review.spec.ts (criar)`, `apps/web/e2e/fixtures/sessionScript.ts (reutilizar; alterar somente se necessário)`, `apps/web/e2e/fixtures/session.ts (reutilizar)`, `apps/web/e2e/fixtures/gitRepository.ts (reutilizar)`.
  - **Testes:** V-14a.
  - **Pronto quando:** `rtk pnpm --dir apps/web e2e:prepare && rtk pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` passa.
  - **Nota:** O roteiro escreve criterios.md antes de emitir bloco, espera mensagem da aprovação antes de simular implementação e escreve review-NNN.md/etapa.md na revisão. Seed semeia apenas pré-condições; decisões são cliques reais. Usar locators acessíveis e sincronização por estado, sem sleeps ou timeout maior.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `apps/web/e2e/route-switch.spec.ts`: padrão ou restrição a consultar.
- `.agents/skills/e2e-environment/SKILL.md`: padrão ou restrição a consultar.
- `.agents/rules/e2e-testing.md`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

§22; não substitui V-13 e não toca GitHub real.

### Skills obrigatórias

- `.agents/skills/e2e-environment/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

Não há spec e2e de revisão nesta árvore; usar route-switch.spec.ts como padrão de jornada. Docker/Postgres e dependências E2E devem estar disponíveis. Falha de ambiente é bloqueio, não sucesso com skip.

## Testes atribuídos

- [ ] V-14a: Operadora autenticada com rota direta aprovada abre sessão → cartão com critérios capturados, clica Aprovar critérios → sessão implementa após mensagem, inicia revisão pela aba → estado Aprovada e relatório acessível · navegador/API/Postgres/captura/fila/worker reais, runtime roteirizado.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- Jornada passa com 1 caso, zero failed/skipped/fixme; relatórios de gates registrados. Nenhum agente real, commit, push ou PR é acionado.
- Registrar passed/failed/skipped do Playwright e executar gates finais do manifesto apenas se ainda não houver evidência atual após a última mudança.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

### 2026-11-27 — 07.1 — Jornada critérios aprovados até revisão Aprovada

- Criei a jornada E2E com fixtures reais de operadora, Issue, clone, API, Postgres, captura e worker; os runtimes `route` e `review` são roteirizados. A operadora aprova critérios e confirma o início da revisão pela UI; a jornada confere Aprovada e abre `review-001.md`.
- Alterei `apps/web/e2e/fixtures/workSeed.ts` fora da lista inicial porque o cleanup compartilhado falhava nas novas FKs de critérios/artefatos e ciclos de revisão. O fixture agora exclui ciclos e critérios antes dos artefatos, permitindo que a jornada limpe seus dados.
- As três primeiras execuções falharam por asserções prematuras sobre a base da revisão e FKs no cleanup. Os snapshots mostraram a confirmação necessária para iniciar revisão com sessão aberta; removi a asserção extra da base, confirmei pela UI e ajustei o cleanup para excluir ciclos e critérios antes de seus artefatos. Não houve aumento de timeout.
- `rtk pnpm --dir apps/web e2e:prepare && rtk pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` — passou: 1 passed, 0 failed, 0 skipped.

### 2026-11-28 — 07.1 — Revalidação após integração · review-006

- Atualizei a jornada para o diálogo de terminal da main: a conversa e o cartão de critérios ficam nesse diálogo, que é fechado antes de abrir o relatório da revisão.
- `pnpm --dir apps/web e2e:prepare` → banco E2E recriado e migrado; `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` → 1 passou, 0 falhou ou pulou. As primeiras execuções mostraram a conversa dentro do diálogo e a sobreposição do diálogo da revisão; a versão final passou sem sleeps ou aumento de timeout.
