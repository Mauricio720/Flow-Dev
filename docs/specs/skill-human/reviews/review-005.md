---
title: "Revisão de conformidade 005: Skill Human"
type: backend
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 005: Skill Human

> **Data:** 2026-12-24 · **Escopo:** feature inteira, com foco nas correções da review-004 e no que elas tocaram · **Intervalo:** `1e7ae8a` + árvore de trabalho não commitada
> **Spec:** `docs/specs/skill-human/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md`, `reviews/review-004.md`, `reviews/correcoes-004.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: APROVADO

As duas correções da review-004 se confirmaram e não quebraram nada nos testes da feature. Não resta achado a corrigir. A feature pode seguir para a Regressão.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/skill-human src/infra/comprehension` | exit 0 · 11 arquivos, 40 testes | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human-` | exit 0 · 20 arquivos, 79 testes | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/skill-human src/features/comprehension` | 13 arquivos, 39 testes passaram | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e skill-human.spec.ts`, sozinho | exit 0 · V-13a passou em 13,6 s | ✅ |
| Sonda da máscara com 37 valores | os sete valores da review-004 são removidos; tipos, chamadas e medidas ficam | ✅ |
| Sonda das 15 skills deste repositório | nenhuma bloqueada; motivos de não leitura coerentes | ✅ |

**Reaproveitado da review-004**, porque o código não mudou desde então: lint do web, testes dos runners de agente (`src/infra/agents`), de `agent-settings`, de migrations e de composição. `packages/api` não tem script de lint. `project-agents` passou na review-001, e os dois E2E-002 de `project-context` seguem classificados como instáveis.

**Não executado:** a suíte completa, que é da Regressão; o e2e completo, que roda na branch base; o `pnpm build`, que passou na review-001, sem mudança de rotas depois; e as CLIs reais.

## Conferência das correções da review-004

| Achado anterior | Situação | Evidência desta sessão |
|---|---|---|
| B-1 segredos sem aspas | ✅ corrigido | `secretMask.ts:19` só preserva número em nome de medida; `secretMask.ts:25` exige um tipo primitivo; os sete casos estão em `secretMask.test.ts:33` |
| M-1 arquivo grande | ✅ corrigido | `guideBundle.ts:71` aceita `too_large`; caso de 1 MB + 1 byte em `skill-human-bundle-citations.test.ts:36` |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a 007 | ✅ | V-01a a V-01o, V-11a, V-11o, V-13a |
| REQ-010 a 016 | ✅ | V-05c, V-05l a V-05x |
| REQ-020 a 027, DEC-07 | ✅ | `guideRelations.test.ts`, V-10a a V-10l |
| REQ-030 a 036 | ✅ | V-04f a V-04r, `skill-human-bundle-citations.test.ts` |
| REQ-040 a 043 | ✅ | V-06a a V-06i |
| REQ-050 a 054 | ✅ | V-07i a V-07m |
| REQ-060 a 062 | ✅ | V-08a a V-08c |
| Regra 7.1: segredos; §18 | ✅ | `secretMask.test.ts` e sonda |
| Demais regras de 7.1 a 7.5 | ✅ | leitura só na pasta da skill; limites e estados testados |
| B-01 a B-10 | ✅ | sem mudança desde a review-003 |
| NFR-01 a 05 | ✅ | V-14a, V-05x, V-09a, gateway de imagem, V-10f, V-10h |
| DEC-01 a 06, DEC-08 | ✅ | isolamento e dependências sem mudança |
| Seção 9, não muda | ✅ | V-09f, V-09g, V-09i |
| Seções 14 e 20 | ✅ | V-12a a V-12d |
| Fora de escopo | ✅ | nada encontrado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md:5`) | ✅ | nenhum adicionado |
| Até 100 linhas por `.ts` (`code-standards.md:37`) | ✅ | maior arquivo tocado nesta rodada: 86 linhas |
| Até 3 parâmetros (`code-standards.md:152`) | ✅ | `guideBundle.ts`, `secretMask.ts` |
| Constantes nomeadas (`code-standards.md:221`) | ✅ | `MEASUREMENT_SUFFIX`, `TYPE_ANNOTATIONS` |
| Camadas (`layered-backend`) | ✅ | disco só por `GuideFolderReader` |
| Regras de e2e (`e2e-testing.md`) | ✅ | |

## Achados
Nenhum.

**Limites conhecidos da máscara, sem correção pedida.** Ela reconhece padrões e não garante todos os casos:
- **Remove a mais**, pela regra "na dúvida, mascarar": `token: Token`, `f(token: string)`, `token: string[]` e texto comum como "outro segredo: confira".
- **Deixa passar** valores sem aspas escritos exatamente como código: `password: P4ss(word)`, igual a uma chamada, e `PASSWORD: Hunter2|null`, igual a uma união de tipos. São formas improváveis de senha, e removê-las tiraria código legítimo que os testes mandam preservar.

## O que depende de você
- **Verificação manual:** gere com o Claude e o Codex reais a experiência de `spec-conformance`, `code-standards` e `AGENTS.md`. Confira se o schema é aceito, se a explicação é fiel e se as ilustrações ajudam.
- **Verificação manual:** compare o consumo da sua assinatura antes e depois de uma geração com duas ilustrações.

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
Nenhuma nas correções. As mini-tarefas estão marcadas, mas as listas de testes de `task_01` a `task_04` continuam com caixas em aberto. É só registro: os testes da feature rodaram e passaram.

## Prompt de correção
Não há correções a fazer.
