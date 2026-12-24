---
title: "Revisão de conformidade 004: Skill Human"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 1
---

# Revisão de conformidade 004: Skill Human

> **Data:** 2026-12-24 · **Escopo:** feature inteira, com foco nas correções da review-003 e no que elas tocaram · **Intervalo:** `1e7ae8a` + árvore de trabalho não commitada
> **Spec:** `docs/specs/skill-human/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md`, `reviews/review-003.md`, `reviews/correcoes-003.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: REPROVADO

As cinco correções da review-003 fazem o que foi pedido, e todos os testes passam, inclusive o e2e. Mas a correção da máscara (M-1) abriu um vazamento: senhas e chaves sem aspas, comuns em YAML, deixaram de ser removidas quando começam com maiúscula ou são só números. É o único bloqueio.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 1 | 0 | 1 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/skill-human src/infra/comprehension src/infra/agents` | exit 0 · 29 arquivos, 131 testes | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human- test/agent-settings test/migrations test/composition` | exit 0 · 24 arquivos, 97 testes; V-14a passou, também com unitários e typecheck em paralelo | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/skill-human` | exit 0 · 13 arquivos, 39 testes | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso anterior (`useConversationScroll.ts`) | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `test:e2e skill-human.spec.ts` | exit 0 · V-13a passou em 13,8 s | ✅ |
| Sonda da máscara: 10 valores, comparados com a regra da review-003 | 6 valores que eram removidos agora aparecem; um sétimo já escapava antes | ❌ B-1 |
| Sonda do catálogo com pastas temporárias e com este repositório | uma listagem por catálogo; motivos e relações certos; um caso de borda (M-1) | 🟡 |

**E2E reaproveitados:** `project-agents` passou na review-001, e os dois E2E-002 de `project-context` seguem classificados como instáveis. O código desses fluxos não mudou.

**Não executado:** a suíte completa, que é da Regressão; o e2e completo, que roda na branch base; o `pnpm build`, que passou na review-001 e não foi repetido porque as rotas não mudaram; e as CLIs reais.

## Conferência das correções da review-003

| Achado anterior | Situação | Evidência desta sessão |
|---|---|---|
| I-1 lista mais lenta | ✅ corrigido | de 101 para 1 listagem; cerca de 110 ms no cenário de 100 itens, contra cerca de 750 ms antes |
| I-2 motivo falso | ✅ corrigido | `docs/guia.md` e `apps/web/x.ts` aparecem com o caminho certo, como fora da pasta da skill |
| M-1 máscara em excesso | ❌ com regressão | os três casos pedidos são preservados, mas segredos também passaram a ser (B-1) |
| M-2 relações | ✅ corrigido | `@import` quebrado não liga à raiz; as duas versões recebem "citado por" |
| M-3 limites de código | ✅ corrigido | 99 linhas; funções com até 3 parâmetros; arquivo de citações executado pelo vitest |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a 007 | ✅ | V-01a a V-01o, V-11a, V-11o, V-13a |
| REQ-010 a 016 | ✅ | V-05c, V-05l a V-05x |
| REQ-020 a 027, DEC-07 | ✅ | `guideRelations.test.ts`, V-10a a V-10l |
| REQ-030 a 035 | ✅ | V-04f a V-04r |
| REQ-036 | ✅ | `skill-human-bundle-citations.test.ts`; borda em M-1 |
| REQ-040 a 043 | ✅ | V-06a a V-06i |
| REQ-050 a 054 | ✅ | V-07i a V-07m |
| REQ-060 a 062 | ✅ | V-08a a V-08c |
| Regra 7.1: segredos; §18 | ❌ | B-1 |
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
| Até 100 linhas por `.ts` (`code-standards.md:37`) | ✅ | maior arquivo tocado: 99 linhas |
| Até 3 parâmetros (`code-standards.md:152`) | ✅ | objetos de parâmetros em `guideBundle.ts` |
| Constantes nomeadas (`code-standards.md:221`) | ✅ | |
| Camadas (`layered-backend`) | ✅ | disco só por `GuideFolderReader` |
| Regras de e2e (`e2e-testing.md`) | ✅ | |

## Achados

Caminhos relativos a `packages/api`.

### B-1 (Bloqueante) — Senhas sem aspas deixaram de ser removidas · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/secretMask.ts:24` — qualquer palavra que começa com maiúscula é tratada como tipo
  - `src/application/services/skill-human/secretMask.ts:18` — qualquer número depois de `:` é preservado
- **Contra:** regra 7.1 ("senha atribuída […] antes de gravar, mostrar ou enviar à IA"); §18; restrição do M-1 na review-003 ("Todos os casos mascarados hoje continuam mascarados").
- **Problema:** estes valores eram removidos na review-003 e agora são mostrados, gravados e enviados à IA:
  - `password: Hunter2xyz`
  - `senha: Mudar123`
  - `token: Xyz123abc`
  - `API_KEY: ABCD1234EFGH`
  - `password: 123456`
  - `DB_PASSWORD: 90210`

  Na sonda, uma skill com `API_KEY: ABCD1234EFGH` na descrição mostrou a chave também na lista. `password: P4ss|Word` já escapava antes e segue o mesmo problema. O caso dos números veio em parte da review-003, que pediu para preservar "números sem aspas depois de `:`" sem limitar o nome.
- **Correção esperada:** na dúvida, mascarar.
  - Tipo só é preservado quando todas as partes parecem tipos e ao menos uma é primitiva: `string`, `number`, `boolean`, `unknown`, `any`, `never`, `void`, `null` ou `undefined`. Assim, `token: string`, `token: string | undefined` e `token: Token | null` ficam; `token: Token` sozinho é mascarado.
  - Número só é preservado quando o nome termina em medida, como `_count`, `_limit`, `_length`, `_size` ou `_ttl`.
  - Chamadas, `await` e `process.env.` continuam como estão.
- **Teste de regressão:** em `secretMask.test.ts`, os seis valores acima e `password: P4ss|Word` são mascarados e `token: string | undefined`, `token: Token | null` e `token_count: 5` são preservados, junto com todos os casos atuais.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts` → passa com os casos novos, que falham no código atual.

### M-1 (Menor) — Arquivo grande do projeto aparece como "não encontrado" · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:70` — só considera existente o que foi lido com sucesso
- **Contra:** REQ-036.
- **Problema:** `docs/grande.md`, com mais de 1 MB, existe na raiz, mas a leitura responde `too_large` e a skill mostra "arquivo não encontrado".
- **Correção esperada:** `too_large` também conta como arquivo existente e recebe `outside_skill`.
- **Teste de regressão:** skill que cita `docs/grande.md`, com mais de 1 MB na raiz, em `test/skill-human-bundle-citations.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle-citations.test.ts` → passa com o caso novo.

## O que depende de você
- **Verificação manual, depois das correções:** gere com o Claude e o Codex reais a experiência de `spec-conformance`, `code-standards` e `AGENTS.md`. Confira se o schema é aceito, se a explicação é fiel e se as ilustrações ajudam.
- **Verificação manual:** compare o consumo da sua assinatura antes e depois de uma geração com duas ilustrações.

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
- **M-1 "corrigido"** → os três casos pedidos passam, mas a restrição de não deixar de mascarar nada foi descumprida (B-1).
- **E2E:** o registro diz que o resultado não foi capturado. Nesta revisão ele rodou e passou.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, M-1 | task_03 | — |

**Podem rodar em paralelo:** não se aplica; há um só lote.

### Lote 1 — Na dúvida, mascarar · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-004.md`, a regra 7.1 e a §18 da spec, `AGENTS.md` e `.agents/rules/code-standards.md`. Caminhos relativos a `packages/api`; SH = `src/application/services/skill-human`.
> 1. **B-1** (03.2) — escreva primeiro os testes em `SH/secretMask.test.ts` e veja-os falhar. Devem ser mascarados: `password: Hunter2xyz`, `senha: Mudar123`, `token: Xyz123abc`, `API_KEY: ABCD1234EFGH`, `password: 123456`, `DB_PASSWORD: 90210` e `password: P4ss|Word`. Devem ser preservados: `token: string | undefined`, `token: Token | null` e `token_count: 5`. Depois corrija `SH/secretMask.ts` pelas regras da "Correção esperada". Se um caso ficar ambíguo, mascare. Nenhum teste atual pode ser removido ou afrouxado.
> 2. **M-1** (03.2) — `SH/guideBundle.ts`: em `projectGuideExists`, `too_large` também significa que o arquivo existe. Teste em `test/skill-human-bundle-citations.test.ts`.
>
> Restrições: `reader.list` não volta para `guideBundle.ts`; sem comentários, `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros. Não rode suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/skill-human`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-` e `pnpm --dir packages/api typecheck`. Com tudo verde e nada mais rodando: `pnpm --dir apps/web test:e2e skill-human.spec.ts`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-004.md`.
