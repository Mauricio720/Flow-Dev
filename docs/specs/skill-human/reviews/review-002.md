---
title: "Revisão de conformidade 002: Skill Human"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 002: Skill Human

> **Data:** 2026-12-24 · **Escopo:** feature inteira, com foco nas correções da review-001 e no que elas tocaram · **Intervalo:** `1e7ae8a` + árvore de trabalho não commitada
> **Spec:** `docs/specs/skill-human/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md`, `reviews/review-001.md`, `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: REPROVADO

O vazamento de segredos em nome e descrição (B-1 da review-001) está corrigido. Mas uma correção criou uma regressão: se a IA sugerir três ilustrações, a geração inteira falha, e um teste de integração da feature quebra. Das 16 correções, 11 se confirmaram, 4 ficaram incompletas e 1 causou essa regressão. A lista de referências não lidas ficou pior que antes.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 1 | 4 | 1 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/skill-human src/infra/comprehension src/infra/agents` | exit 0 · 125 testes | ✅ |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension- test/skill-human- test/agent-settings` | exit 1 · 20 de 21 arquivos, 87 de 88 testes; falhou "asks for at most two illustrations even when three are suggested" | ❌ B-1 |
| Integração: `test/migration test/composition` | exit 0 · 2 arquivos, 5 testes | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/skill-human src/lib/navigation/projectRoutes.test.ts src/features/projects/project-shell src/features/projects/project-settings` | exit 0 · 86 testes | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso anterior (`useConversationScroll.ts`) | ✅ |
| 15 mutações em memória: as 9 da review-001 e 6 novas | 14 derrubam testes; 1 sobrevive (M-1) | 🟡 |
| Sonda do catálogo com os guias deste repositório | confirmou I-1, I-2 e I-4 | ❌ |

**E2E não executado nesta rodada.** A regra pede e2e só depois que os outros testes passam, e um falha. O fluxo também muda na próxima correção. O arquivo `apps/web/test-results/.last-run.json`, das 19:41, registra `passed` e é posterior à última mudança de código, mas não substitui uma execução minha. A V-13a precisa rodar na próxima rodada. `project-agents` e os dois E2E-002 de `project-context` mantêm o resultado da review-001 (aprovado e instáveis), porque o código desses fluxos não mudou.

**Também não executado:** a suíte completa, que é da Regressão; o e2e completo, que roda na branch base; o `pnpm build`, que passou na review-001 e não foi repetido porque as rotas não mudaram; e as CLIs reais.

## Conferência das correções da review-001

| Achado anterior | Situação | Evidência desta sessão |
|---|---|---|
| B-1 segredo em nome e descrição | ✅ corrigido | `projectGuideCatalog.ts:26`; retirar a máscara derruba o teste novo |
| I-1 nomes de senha | 🟡 parcial | os cinco formatos são mascarados; restam nomes comuns e código alterado (I-4) |
| I-2 leitura fora da pasta da skill | ✅ corrigido | `guideBundle.ts:54`; `quick-commit` não lê mais `git-workflow` |
| I-3 referências não lidas | ❌ aberto | repetidos e `@` corrigidos; a lista agora se enche de comandos e nomes (I-1) |
| I-4 relações | 🟡 parcial | `@AGENTS.md` certo; trecho de código liga a dois arquivos (I-2) |
| I-5 nome de rule | ✅ corrigido | `code-standards`, `a/api/rest` e `b/api/rest`, sem aviso falso |
| I-6 descrição | ✅ corrigido | rules e instruções reais mostram o primeiro parágrafo |
| I-7 rule que é link | ✅ corrigido | retirar o suporte derruba o teste |
| I-8 condição inexistente | 🟡 parcial | some só a regra, não a simulação (I-3) |
| I-9 instruções do agente | ✅ corrigido | naturezas com exemplos, forças, papéis e limites |
| I-10 testes do núcleo e da fila | ❌ com regressão | as 8 mutações do achado agora derrubam testes; o limite novo de ilustrações quebrou a geração (B-1) e faltam casos (M-1) |
| I-11 testes da leitura | ✅ corrigido | casos presentes; retirar o limite total derruba teste |
| I-12 espera do e2e | ✅ no código | `exact: true` e limpeza em `finally`; execução pendente |
| M-1 chave da ilustração | ✅ corrigido | retirar o filtro derruba o teste |
| M-2 padrões | ✅ corrigido | arquivos do achado até 100 linhas; funções com até 3 parâmetros; `MAX_DISCARDED_RATIO` |
| M-3 código sem uso | ✅ corrigido | sem ocorrências; recuo certo |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a 007 | ✅ | catálogo com os guias reais; V-01a a V-01o, V-11a, V-11o |
| REQ-010 a 016 | ✅ | V-05l a V-05x; `comprehension-dao.test.ts` |
| REQ-020 a 023, 025, 027 | ✅ | sem mudança desde a review-001; V-10a a V-10l |
| REQ-024 | 🟡 | simulação com regra inválida continua na tela (I-3) |
| REQ-026, DEC-07 | 🟡 | relação falsa em citação por código (I-2) |
| REQ-030 a 035 | ✅ | V-04f a V-04q; retirar a contagem de descartes derruba 2 testes |
| REQ-036 | 🔀 | dezenas de itens que não são arquivos (I-1) |
| REQ-040 a 043 | ✅ | V-06a a V-06i |
| REQ-050 | 🔀 | três sugestões derrubam a geração (B-1) |
| REQ-051 a 054 | ✅ | V-07i a V-07m, V-11l |
| REQ-060 a 062 | ✅ | V-08a a V-08c |
| Regra 7.1: lido junto | ✅ | `guideBundle.ts:53-54` |
| Regra 7.1 e §18: segredos | 🟡 | I-4 |
| Regras 7.2 a 7.5 | ✅ | V-01m, V-01n, V-05p |
| B-01 a B-10 | ✅ | V-05e prova o limite exato de 10 min |
| NFR-01, 02, 04, 05 | ✅ | V-14a, V-05x, gateway de imagem, V-10f, V-10h |
| NFR-03 | ✅ | `comprehensionClaim.ts:12-14`; a trava de simultâneos não é provada (M-1) |
| DEC-01 a 06, DEC-08 | ✅ | as correções não mudaram o isolamento nem dependências |
| Seção 9, não muda | ✅ | V-09f, V-09g, V-09i |
| Seções 14 e 20 | ✅ | migration e rollback passam; V-12d agora inclui imagem |
| §21, instruções com exemplos | ✅ | `resources/agents/skill-human/SKILL.md:7` |
| Fora de escopo | ✅ | nada encontrado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md:5`) | ✅ | nenhum adicionado |
| Até 100 linhas por `.ts` (`code-standards.md:37`) | ✅ | maior arquivo tocado pelas correções: 99 linhas |
| Até 3 parâmetros (`code-standards.md:152`) | ✅ | objetos de parâmetros nas cinco funções |
| Constantes nomeadas (`code-standards.md:221`) | 🟡 | o `2` novo de `experienceSchema.ts:19` sai com B-1 |
| Camadas (`layered-backend`) | ✅ | sem mudança de fronteira |
| Regras de e2e (`e2e-testing.md`) | ✅ | localizador exato e limpeza na falha |

## Achados

Caminhos relativos a `packages/api`, salvo indicação.

### B-1 (Bloqueante) — Três ilustrações sugeridas derrubam a geração inteira · task_01 · 01.2 e task_06 · 06.3
- **Onde:**
  - `src/application/comprehension/experienceSchema.ts:19` — `if (keys.length > 2) context.addIssue(...)`
  - `src/application/comprehension/experienceSchema.test.ts:55` — espera a recusa
  - `docs/specs/skill-human/task_01.md:110` — V-04c lista "3 ilustrações" entre as recusas
- **Contra:** REQ-050 ("gerar sozinho as ilustrações sugeridas, no máximo 2"); desvio registrado na 06.3 ("`pruneBlocks` limita a 2 ilustrações"); `test/comprehension-illustration-worker.test.ts:31`.
- **Problema:** antes, a terceira ilustração era descartada e a experiência ficava pronta. Agora a resposta vira `invalid_output`, sem segunda tentativa. A pessoa perde o texto e o consumo da assinatura por causa de uma imagem a mais. O limite não aparece no schema enviado à IA, só nas instruções, então o caso é possível. A recusa segue a V-04c, mas contradiz o comportamento registrado e testado na 06.3.
- **Correção esperada:** retirar a recusa do schema e manter o corte em `pruneBlocks.ts`. A V-04c deixa de pedir recusa para ilustrações, e a §15 da spec passa a dizer: "Ilustrações acima de 2 são descartadas; a experiência continua válida."
- **Teste de regressão:** o teste do worker que hoje falha e um caso em `pruneBlocks.test.ts`: três ilustrações viram as duas primeiras.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-illustration-worker.test.ts` → 5 testes passam.

### I-1 (Importante) — "Não lidas" mostra comandos e nomes como se fossem arquivos · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/citedReferences.ts:20` — todo trecho de código vira referência
  - `src/application/services/skill-human/citedReferences.ts:21` — filtra só o que tem espaço
  - `src/application/services/skill-human/guideBundle.ts:40` — o que não é `.md` nem `.txt` vira `unsupported`
  - `src/application/services/skill-human/guideBundle.ts:44` — `missing` para arquivo que existe na raiz do projeto
  - `src/application/services/skill-human/guideBundle.ts:49` — o mesmo ruído como `second_level`
- **Contra:** REQ-036 ("as referências citadas que não foram lidas, com o motivo"); I-3 da review-001, itens 2 e 4.
- **Problema:** para reconhecer `scripts/x.py`, a correção passou a aceitar qualquer trecho de código. Neste repositório, `skill-creator` lista 132 itens não lidos, `qa-report` 127, `spec-conformance` 124 e `e2e-environment` 67. Entre eles estão `--no-verify`, `main`, `Pass`, `gh` e `toBeTruthy`, exibidos como "formato que não é lido". Além disso, `AGENTS.md` e `.agents/rules/code-standards.md`, citados por `git-workflow`, ainda aparecem como "arquivo não encontrado", embora existam.
- **Correção esperada:**
  - Links Markdown contam como referência, menos URLs e âncoras.
  - Trecho de código só conta quando tem forma de arquivo: nome com extensão, sem `<`, `>`, `*`, `(`, `:` nem `--` no início. Se a extensão não for `.md` nem `.txt`, também precisa ter uma pasta no caminho.
  - Referência que não existe na pasta da skill, mas existe a partir da raiz do projeto, recebe `outside_skill`.
  - As mesmas regras valem para o segundo nível.
- **Teste de regressão:** skill com `` `--no-verify` ``, `` `main` ``, `` `task_<id>.md` ``, `` `scripts/x.py` ``, `` `AGENTS.md` `` (existente na raiz) e um link `https://`. `unread` traz só `scripts/x.py` como `unsupported` e `AGENTS.md` como `outside_skill`. Repita os três primeiros dentro de uma referência lida: nada entra como `second_level`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts` → passa com o caso novo.

### I-2 (Importante) — Caminho em trecho de código ainda cria relação falsa · task_03 · 03.4
- **Onde:**
  - `src/application/services/skill-human/guideRelations.ts:36` — aceita o caminho local e o da raiz ao mesmo tempo
  - `src/application/services/skill-human/guideRelations.ts:19` — exclui só o próprio item, não o arquivo que faz a citação
- **Contra:** REQ-026, DEC-07; I-4 da review-001 ("resolvidos primeiro a partir do arquivo que cita").
- **Problema:** `` `AGENTS.md` `` em `apps/web/CLAUDE.md:3` liga ao `AGENTS.md` da raiz e ao de `apps/web`. Como o `CLAUDE.md` importa o `AGENTS.md`, a página também mostra `apps/web/AGENTS.md:3` citando `apps/web/AGENTS.md`, um arquivo que cita a si mesmo.
- **Correção esperada:** cada caminho liga a no máximo um item: primeiro o relativo ao arquivo que cita; se não houver, o da raiz. O arquivo que contém a citação nunca é o destino.
- **Teste de regressão:** com `AGENTS.md` e `apps/web/AGENTS.md`, o trecho `` `AGENTS.md` `` em `apps/web/CLAUDE.md` liga só a `apps/web/AGENTS.md`; o mesmo trecho em `apps/web/AGENTS.md` liga só à raiz, também quando o texto chega importado pelo `CLAUDE.md`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` → passa com os casos novos.

### I-3 (Importante) — Simulação com regra inválida continua na tela · task_01 · 01.4
- **Onde:**
  - `src/application/comprehension/pruneBlocks.ts:44` — remove só a regra
  - `src/application/comprehension/pruneBlocks.test.ts:27` — testa apenas simulação com uma regra
- **Contra:** task_01, detalhe "Poda" ("O bloco some quando fica […] com estrutura quebrada: […] regra que cita condição inexistente"); I-8 da review-001.
- **Problema:** com uma regra inválida e outra válida, a simulação permanece sem a regra. A pessoa escolhe a condição afetada e vê a consequência padrão ou a de outra regra, sem saber que falta uma. Reproduzido: duas regras, uma inválida, e o bloco ficou com uma.
- **Correção esperada:** uma regra que cita condição ou opção inexistente remove a simulação inteira. Regra que só perdeu as afirmações continua sendo removida sozinha (V-04o).
- **Teste de regressão:** simulação com uma regra válida e outra que cita condição inexistente → nenhum bloco; o mesmo com opção inexistente.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/pruneBlocks.test.ts` → passa com os casos novos.

### I-4 (Importante) — A máscara deixa passar nomes comuns de segredo e altera código · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/secretMask.ts:4` — o nome precisa terminar em `password`, `secret`, `token` ou similar
  - `src/application/services/skill-human/secretMask.ts:8` — a chave JSON perde as aspas
  - `src/application/services/skill-human/secretMask.ts:12` — só preserva `process.env.` e sete tipos
- **Contra:** regra 7.1 ("senha atribuída"); task_03, detalhe "Segredos" ("valor **literal** atribuído a nome de senha, segredo ou token").
- **Problema:**
  - `AWS_SECRET_ACCESS_KEY=abcd1234` e `SECRET_KEY=abcd1234` passam sem máscara.
  - Expressões viram segredo: em `trpc-nextjs`, `const token = await getAccessToken();` aparece como `const token = [segredo removido] getAccessToken();`, na tela e no pedido à IA. O mesmo ocorre com `token: z.string()` e `token: Token | null`.
  - `"password": "abc123"` vira `password: [segredo removido]`, sem as aspas da chave.
  - Parte disso já existia na review-001, que não listou estes casos.
- **Correção esperada:** mascarar também nomes que contêm `secret`, `password` ou `token` seguidos de `_KEY`, `_ACCESS_KEY` ou equivalente. Em valor sem aspas, preservar chamadas, `await` e tipos; atribuições no estilo `.env` (`NOME=valor`) continuam mascaradas. Manter as aspas da chave.
- **Teste de regressão:** os dois nomes novos, as três expressões preservadas e a chave JSON com aspas em `secretMask.test.ts`, junto com os casos atuais.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts` → passa com os casos novos.

### M-1 (Menor) — Três testes atribuídos ainda diferem da tarefa · task_02 · 02.2 e 02.3; task_04 · 04.3
- **Onde:**
  - `test/comprehension-claim.test.ts:19` — V-09a pede dois `claim` simultâneos; o teste faz um depois do outro
  - `test/comprehension-dao.test.ts:40` — V-05c pede os cinco estados da §7.4; o teste confere os estados do pedido
  - `src/infra/comprehension/localComprehensionTextGateway.test.ts:44` — V-05i pede Claude e Codex; só há Claude
- **Contra:** "Testes atribuídos" de `task_02.md` e `task_04.md`; NFR-03.
- **Problema:** retirar a trava de `comprehensionClaim.ts:12` não derruba teste, e é ela que impede dois textos simultâneos na mesma máquina. Os outros dois casos têm cobertura parcial em V-01n e V-09h, por isso o risco é menor.
- **Correção esperada:** dois `claim` em `Promise.all`, com só um entregue; cinco itens nos estados sem experiência, em geração, pronta, fonte mudou e falhou; a mesma resposta válida pelos runners de Claude e Codex.
- **Teste de regressão:** os próprios casos. Se a disputa entre os `claim` não falhar sempre sem a trava, repita-a algumas vezes no mesmo teste.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-claim.test.ts test/comprehension-dao.test.ts` e `pnpm --dir packages/api exec vitest run src/infra/comprehension/localComprehensionTextGateway.test.ts` → passam.

## O que depende de você
- **Verificação manual, depois das correções:** gere com o Claude e o Codex reais a experiência de `spec-conformance`, `code-standards` e `AGENTS.md`. Confira se o schema é aceito, se a explicação é fiel e se as ilustrações ajudam.
- **Verificação manual:** compare o consumo da sua assinatura antes e depois de uma geração com duas ilustrações.

## Falhas preexistentes
Nenhuma. A falha de integração vem das correções desta rodada: o mesmo teste passou na review-001.

## Divergências entre o relatório do implementador e a evidência
- **I-10 "corrigido"** → o limite novo quebrou `comprehension-illustration-worker.test.ts`, que não estava entre os comandos do lote 3 nem foi rodado (B-1).
- **I-3 "corrigido"** → a lista ficou maior e com itens que não são arquivos (I-1).
- **I-4 "corrigido"** → o teste novo usa o caminho completo e não cobre `` `AGENTS.md` `` em subpasta (I-2).
- **I-8 "corrigido"** → vale só quando a simulação tem uma única regra (I-3).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1, I-3, M-1 | task_01, task_02, task_04, task_06 | — |
| 2 | backend | critical | I-4, I-1, I-2 | task_03 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos). O e2e roda uma vez, depois dos dois.

### Lote 1 — Núcleo sem perder experiências · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-002.md` (B-1, I-3 e M-1), `AGENTS.md`, `.agents/rules/code-standards.md` e a skill `software-testing`. Caminhos relativos a `packages/api`.
> 1. **B-1** (task_01 · 01.2, task_06 · 06.3) — `src/application/comprehension/experienceSchema.ts`: retire a recusa por mais de 2 ilustrações; o corte fica em `pruneBlocks.ts` (REQ-050). Em `experienceSchema.test.ts`, troque a expectativa da linha 55. Em `pruneBlocks.test.ts`, prove que três ilustrações viram as duas primeiras. Ajuste a V-04c em `docs/specs/skill-human/task_01.md` e acrescente à §15 da spec, em "Limites": "Ilustrações acima de 2 são descartadas; a experiência continua válida."
> 2. **I-3** (task_01 · 01.4) — `src/application/comprehension/pruneBlocks.ts`: regra que cita condição ou opção inexistente remove a simulação inteira; regra que só perdeu afirmações continua saindo sozinha. Teste com uma regra válida e outra inválida.
> 3. **M-1** (task_02, task_04) — complete V-09a com `claim` simultâneos, V-05c com os cinco estados da §7.4 e V-05i com o Codex. Confira a V-09a retirando por um momento a trava de `comprehensionClaim.ts:12`: o teste precisa falhar. Restaure em seguida.
>
> Restrições: sem comentários, `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros, sem dependência nova. Não rode suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/comprehension src/infra/comprehension`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-` e `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-002.md`.

### Lote 2 — Segredos, referências e relações · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-002.md` (I-4, I-1 e I-2), a regra 7.1 da spec, os detalhes da `task_03.md` e `.agents/rules/code-standards.md`. Caminhos relativos a `packages/api`; todos os arquivos ficam em `src/application/services/skill-human`.
> 1. **I-4** (03.2) — `secretMask.ts`: mascare `AWS_SECRET_ACCESS_KEY=abcd1234` e `SECRET_KEY=abcd1234`; preserve `const token = await getAccessToken();`, `token: z.string()` e `token: Token | null`; mantenha as aspas da chave JSON. Os casos atuais continuam valendo. Na dúvida entre mascarar e preservar um valor literal, mascare.
> 2. **I-1** (03.2) — `citedReferences.ts` e `guideBundle.ts`: aplique as quatro regras da "Correção esperada" do achado, também no segundo nível (REQ-036). Teste em `test/skill-human-bundle.test.ts`, que está com 99 linhas: crie outro arquivo para os casos novos.
> 3. **I-2** (03.4) — `guideRelations.ts`: cada caminho liga a no máximo um item, primeiro o relativo e depois o da raiz, e nunca ao arquivo que contém a citação (REQ-026). Teste em `guideRelations.test.ts`.
> 4. Liste os guias deste repositório com `ProjectGuideCatalog` e mostre as referências não lidas e as relações de `git-workflow`, `spec-conformance`, `trpc-nextjs` e `apps/web/CLAUDE.md`. Nenhum comando ou nome solto pode aparecer. O script fica fora do repositório.
>
> Restrições: a skill continua lendo só arquivos da própria pasta; nome e descrição continuam saindo do texto mascarado; sem comentários, `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros. Não rode suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/skill-human`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-` e `pnpm --dir packages/api typecheck`. Depois dos dois lotes, com tudo verde e nada mais rodando: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e skill-human.spec.ts`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-002.md`.
