---
title: "Revisão de conformidade 003: Skill Human"
type: backend
complexity: high
verdict: REPROVADO
lotes: 1
---

# Revisão de conformidade 003: Skill Human

> **Data:** 2026-12-24 · **Escopo:** feature inteira, com foco nas correções da review-002 e no que elas tocaram · **Intervalo:** `1e7ae8a` + árvore de trabalho não commitada
> **Spec:** `docs/specs/skill-human/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md`, `reviews/review-002.md`, `reviews/correcoes-002.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: REPROVADO

Não há bloqueantes, e a regressão das três ilustrações foi corrigida. Restam dois achados importantes na mesma função: a correção das referências relê a pasta inteira a cada arquivo ausente, o que deixa a lista cerca de 10 vezes mais lenta no teste de 100 itens, e ela ainda diz "arquivo não encontrado" para arquivos que existem no projeto.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 2 | 3 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/skill-human src/infra/comprehension src/infra/agents` | exit 0 · 29 arquivos, 129 testes | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human- test/agent-settings test/migrations test/composition` | exit 1 · 94 de 95 testes; V-14a levou 4,5 s, com limite de 2 s | ⚠️ I-1 |
| `test/skill-human-list.test.ts` sozinho, três vezes | exit 0 · 4 testes em cada; o caso V-14a inteiro levou de 1,1 a 1,4 s | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/skill-human` | exit 0 · 13 arquivos, 39 testes | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso anterior (`useConversationScroll.ts`) | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `test:e2e skill-human.spec.ts` | exit 0 · V-13a passou em 14,3 s | ✅ |
| Mutações em memória: trava dos `claim`, corte de ilustrações e regra inválida da simulação | as três derrubam testes | ✅ |
| Sondas com pastas temporárias e com este repositório | confirmaram I-1, I-2, M-1 e M-2 | ❌ |

**Sobre o V-14a:** ele falhou quando a integração rodou junto com os testes unitários e o typecheck. A carga explica parte do tempo, mas a causa está no código (I-1). O teste passou na review-002, antes desta correção.

**E2E reaproveitados:** `project-agents` passou na review-001, e os dois E2E-002 de `project-context` seguem classificados como instáveis. O código desses fluxos não mudou desde então.

**Não executado:** a suíte completa, que é da Regressão; o e2e completo, que roda na branch base; o `pnpm build`, que passou na review-001 e não foi repetido porque as rotas não mudaram; e as CLIs reais.

## Conferência das correções da review-002

| Achado anterior | Situação | Evidência desta sessão |
|---|---|---|
| B-1 três ilustrações | ✅ corrigido | schema aceita, `pruneBlocks` mantém duas; o teste do worker passa; §15 e V-04c atualizadas |
| I-1 "Não lidas" com comandos | 🟡 parcial | comandos sumiram: `skill-creator` foi de 132 para 10 itens e `qa-report`, de 127 para 6; o motivo ainda é falso em parte (I-2) e a solução criou I-1 |
| I-2 relação falsa por código | ✅ corrigido | `apps/web/CLAUDE.md:3` liga só a `apps/web/AGENTS.md`; nenhum arquivo cita a si mesmo; restam casos de borda (M-2) |
| I-3 simulação com regra inválida | ✅ corrigido | a simulação some, com teste de duas regras |
| I-4 máscara | 🟡 parcial | `SECRET_KEY`, `AWS_SECRET_ACCESS_KEY` e a chave JSON certos; ainda altera parte do código (M-1) |
| M-1 testes atribuídos | ✅ corrigido | retirar a trava derruba a V-09a; V-05c e V-05i completas |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a 007 | ✅ | V-01a a V-01o, V-11a, V-11o, V-13a |
| REQ-010 a 016 | ✅ | V-05c, V-05l a V-05x |
| REQ-020 a 025, 027 | ✅ | `pruneBlocks.ts:40`; V-04o, V-10a a V-10l |
| REQ-026, DEC-07 | 🟡 | relações reais certas; dois casos de borda (M-2) |
| REQ-030 a 035 | ✅ | V-04f a V-04r |
| REQ-036 | 🟡 | motivo e caminho falsos para arquivos do projeto (I-2) |
| REQ-040 a 043 | ✅ | V-06a a V-06i |
| REQ-050 a 054 | ✅ | V-07i a V-07m; corte em duas ilustrações |
| REQ-060 a 062 | ✅ | V-08a a V-08c |
| Regras 7.1 a 7.5 | ✅ | os nomes de segredo das revisões anteriores são mascarados; excesso de máscara em M-1 |
| B-01 a B-10 | ✅ | sem mudança desde a review-002 |
| NFR-01 | 🟡 | dentro do limite sem carga; passa dele com a máquina ocupada (I-1) |
| NFR-02, 04, 05 | ✅ | V-05x, gateway de imagem, V-10f, V-10h |
| NFR-03 | ✅ | V-09a com `claim` simultâneos |
| DEC-01 a 06, DEC-08 | ✅ | isolamento e dependências sem mudança |
| Seção 9, não muda | ✅ | V-09f, V-09g, V-09i |
| Seções 14 e 20 | ✅ | V-12a a V-12d |
| Fora de escopo | ✅ | nada encontrado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md:5`) | ✅ | nenhum adicionado |
| Até 100 linhas por `.ts` (`code-standards.md:37`) | ❌ | `test/skill-human-bundle.test.ts` com 102 (M-3) |
| Até 3 parâmetros (`code-standards.md:152`) | ❌ | `failedReference` com 6 (M-3) |
| Constantes nomeadas (`code-standards.md:221`) | ✅ | o `2` sem nome saiu do schema |
| Camadas (`layered-backend`) | ✅ | leitura de disco continua atrás de `GuideFolderReader` |
| Regras de e2e (`e2e-testing.md`) | ✅ | V-13a espera a região certa e limpa a pasta |

## Achados

Caminhos relativos a `packages/api`.

### I-1 (Importante) — Cada referência ausente relê a pasta inteira · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:60` — `projectGuideExists` chama `reader.list(folder)`
  - `src/application/services/skill-human/guideBundle.ts:57` — chamada para cada referência não encontrada
- **Contra:** NFR-01 ("a lista com 100 itens carrega em até 2 s"); V-14a.
- **Problema:** `reader.list` roda `git ls-files` e percorre as pastas de rules e skills. Na pasta do V-14a isso acontece 101 vezes, em vez de 1. Medido sem carga: de 646 a 835 ms, contra cerca de 70 ms com uma só listagem. Neste repositório são 60 listagens: cerca de 600 ms contra 150 ms. O custo cresce com itens vezes referências ausentes, e abrir ou gerar um item também passa por essa leitura.
- **Correção esperada:** conferir só o arquivo citado, com uma leitura de `reader.read(folder, projectPath)`, sem listar a pasta. O conteúdo lido serve apenas para saber se o arquivo existe e não entra em `files`.
- **Teste de regressão:** catálogo com várias skills que citam arquivos ausentes, usando um leitor que conta as chamadas: `list` é chamado uma vez.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts test/skill-human-list.test.ts` → passa com o caso novo; `grep -n "reader.list" packages/api/src/application/services/skill-human/guideBundle.ts` → nenhuma saída.

### I-2 (Importante) — Arquivo do projeto ainda aparece como "não encontrado" · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:60` — só reconhece skills, rules e instruções
  - `src/application/services/skill-human/guideBundle.ts:40` — `unsupported` sai antes de conferir a raiz, com o caminho da pasta da skill
- **Contra:** REQ-036; I-1 da review-002 ("Referência que não existe na pasta da skill, mas existe a partir da raiz do projeto, recebe `outside_skill`").
- **Problema:** uma skill que cita `` `docs/guia.md` ``, existente no projeto, mostra `.agents/skills/a/docs/guia.md` como "arquivo não encontrado". Com `` `apps/web/x.ts` ``, mostra `.agents/skills/a/apps/web/x.ts` como "formato que não é lido", um caminho que não existe. Neste repositório, `e2e-environment` tem casos assim, como `packages/api/test/databaseMigrations.ts`.
- **Correção esperada:** quando a referência não existe na pasta da skill, mas existe a partir da raiz, `unread` mostra o caminho da raiz com `outside_skill`, para qualquer arquivo e extensão. `scripts/x.py` dentro da skill continua `unsupported`, e um `.md` ausente nos dois lugares continua `missing`.
- **Teste de regressão:** skill que cita `docs/guia.md` e `apps/web/x.ts`, existentes na raiz, `scripts/x.py`, existente na skill, e `nada.md`, inexistente; cada um com o caminho e o motivo acima.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-` → passa com o caso novo.

### M-1 (Menor) — A máscara ainda altera código sem segredo · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/secretMask.ts:4` — separa o valor na primeira aspa e aceita qualquer sufixo depois de `token_`
  - `src/application/services/skill-human/secretMask.ts:18` — `string | null` não consta entre os tipos preservados
- **Contra:** task_03, detalhe "Segredos" ("valor **literal**"); I-4 da review-002.
- **Problema:** nenhum segredo vaza nestes casos, mas o texto mostrado e enviado à IA muda:
  - `token: string | null` vira `[segredo removido]`; na review-002 esse caso era preservado.
  - `const token = headers.get("authorization")` vira `const token = [segredo removido]"authorization")`. Ocorre em `trpc-nextjs`, `references/nextjs-wiring.md:39`.
  - `token_count: 5` também é mascarado.
- **Correção esperada:** preservar uniões de tipos, chamadas com argumento entre aspas e números sem aspas depois de `:`. Todos os casos mascarados hoje continuam mascarados.
- **Teste de regressão:** as três linhas em `secretMask.test.ts`, junto com os casos atuais.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts` → passa.

### M-2 (Menor) — Dois casos de borda nas relações · task_03 · 03.4
- **Onde:**
  - `src/application/services/skill-human/guideRelations.ts:39` — `@import` também tenta a raiz
  - `src/application/services/skill-human/guideRelations.ts:33` — citação por nome fica só com o primeiro item
- **Contra:** REQ-026; regra 7.1 (`@caminho`).
- **Problema:**
  - `@AGENTS.md` em `apps/web/CLAUDE.md`, sem `apps/web/AGENTS.md`, cria relação com o `AGENTS.md` da raiz. A mesma página informa que o arquivo importado não foi encontrado.
  - Quando `demo` tem versões diferentes em `.agents/` e `.claude/`, uma citação a `demo` só aparece na primeira. A outra perde o "citado por", que existia antes da correção.
  - A redação de I-2 na review-002 pedia no máximo um item por caminho e não separava estes casos.
- **Correção esperada:** `@import` resolve só a partir do arquivo que cita. Citação por nome liga a todas as versões daquele nome. Caminhos em links e código continuam ligando a no máximo um item.
- **Teste de regressão:** os dois casos em `guideRelations.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` → passa.

### M-3 (Menor) — Limites de parâmetros e de linhas · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:55` — `failedReference` com 6 parâmetros
  - `test/skill-human-bundle.test.ts:1` — 102 linhas
  - `test/skill-human-bundle-citations.ts:8` — teste dentro de função exportada, em arquivo que o vitest não executa sozinho
- **Contra:** `.agents/rules/code-standards.md:37` e `:152`.
- **Problema:** foge do padrão. Além disso, rodar o arquivo de citações pelo nome não executa teste nenhum.
- **Correção esperada:** objeto de parâmetros e o caso movido para `test/skill-human-bundle-citations.test.ts`, com seu próprio `describe`.
- **Teste de regressão:** não se aplica.
- **Conferência:** `wc -l packages/api/test/skill-human-bundle.test.ts` → até 100; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle` → 2 arquivos passam; `grep -n "function failedReference" packages/api/src/application/services/skill-human/guideBundle.ts` → até 3 parâmetros ou nenhuma saída.

## O que depende de você
- **Verificação manual, depois das correções:** gere com o Claude e o Codex reais a experiência de `spec-conformance`, `code-standards` e `AGENTS.md`. Confira se o schema é aceito, se a explicação é fiel e se as ilustrações ajudam.
- **Verificação manual:** compare o consumo da sua assinatura antes e depois de uma geração com duas ilustrações.

## Falhas preexistentes
Nenhuma. A lentidão do V-14a vem da correção de referências desta rodada.

## Divergências entre o relatório do implementador e a evidência
- **I-1 "corrigido"** → vale para comandos e para skills, rules e instruções; outros arquivos do projeto continuam com motivo falso (I-2), e a solução multiplicou as leituras da pasta (I-1).
- **I-4 "corrigido"** → os casos listados passam, mas `token: string | null` deixou de ser preservado (M-1).

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | I-1, I-2, M-1, M-2, M-3 | task_03 | — |

**Podem rodar em paralelo:** não se aplica; há um só lote, porque as correções tocam os mesmos arquivos.

### Lote 1 — Referências rápidas e verdadeiras · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-003.md`, a regra 7.1 da spec, os detalhes da `task_03.md`, `AGENTS.md` e `.agents/rules/code-standards.md`. Caminhos relativos a `packages/api`; SH = `src/application/services/skill-human`.
> 1. **I-1** (03.2) — `SH/guideBundle.ts`: retire `reader.list`. Para saber se a referência existe a partir da raiz, leia só aquele arquivo com `reader.read`, sem pôr o conteúdo em `files` (NFR-01). Teste com um leitor que conta as chamadas: `list` acontece uma vez por catálogo.
> 2. **I-2** (03.2) — `SH/guideBundle.ts`: referência ausente na pasta da skill e existente na raiz aparece com o caminho da raiz e `outside_skill`, para qualquer extensão. `scripts/x.py` da skill continua `unsupported`; `.md` ausente nos dois lugares continua `missing` (REQ-036).
> 3. **M-3** — `failedReference` com até 3 parâmetros; mova o caso de `test/skill-human-bundle-citations.ts` para `test/skill-human-bundle-citations.test.ts`, junto com os casos novos de I-2, e deixe `test/skill-human-bundle.test.ts` com até 100 linhas.
> 4. **M-1** (03.2) — `SH/secretMask.ts`: preserve `token: string | null`, `const token = headers.get("authorization")` e `token_count: 5`. Nenhum caso mascarado hoje pode deixar de ser; na dúvida sobre um valor literal, mascare.
> 5. **M-2** (03.4) — `SH/guideRelations.ts`: `@import` resolve só a partir do arquivo que cita; citação por nome liga a todas as versões do nome; caminhos em links e código ligam a no máximo um item.
>
> Restrições: a skill continua lendo só arquivos da própria pasta; nome e descrição continuam saindo do texto mascarado; não aumente o limite do V-14a nem o `testTimeout`; sem comentários, `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros. Não rode suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/skill-human`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human- test/comprehension-requests test/comprehension-view` e `pnpm --dir packages/api typecheck`. Com tudo verde e nada mais rodando: `pnpm --dir apps/web test:e2e skill-human.spec.ts`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-003.md`.
