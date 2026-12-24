---
title: "Revisão de conformidade 001: Skill Human"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: Skill Human

> **Data:** 2026-12-24 · **Escopo:** feature inteira (9 de 9 tarefas `completed`), mudanças não commitadas · **Intervalo:** `1e7ae8a` + árvore de trabalho
> **Spec:** `docs/specs/skill-human/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

Um segredo escrito na descrição ou no nome de um item aparece na tela sem máscara (B-1). Além disso, a leitura dos guias tem desvios que aparecem já com os arquivos deste repositório: arquivos fora da pasta da skill são lidos, há relações falsas e a lista de referências não lidas está errada. O núcleo de geração, o acesso, os workers, a migration e as telas atendem à spec, mas parte dos testes atribuídos não existe.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 1 | 12 | 3 | 2 |

## Verificação executada

Comandos rodados nesta sessão, a partir da raiz do repositório.

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/skill-human src/infra/comprehension src/infra/agents` | exit 0 · 28 arquivos, 114 testes | ✅ |
| Integração da API, grupo 1: `comprehension-*` de worker, pool, fonte nova, claim, settlement e DAO | exit 0 · 8 arquivos, 28 testes | ✅ |
| Integração da API, grupo 2: `skill-human-*`, demais `comprehension-*`, `agent-settings*`, composição e migrations | exit 0 · 14 arquivos, 54 testes | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/skill-human src/lib/navigation/projectRoutes.test.ts src/features/projects/project-shell src/features/projects/project-settings` | exit 0 · 20 arquivos, 85 testes | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso anterior (`useConversationScroll.ts`) | ✅ |
| `pnpm build` (há rotas novas) | exit 0 · 4 avisos "Dynamic filesystem access", um deles novo, em `fsGuideFolderReader.ts:30` | ✅ |
| `pnpm --dir apps/web e2e:prepare` e `test:e2e skill-human.spec.ts project-agents.spec.ts project-context.spec.ts` | exit 1 · 4 passaram, 3 falharam, 0 pulados | ⚠️ instáveis |
| Os três que falharam, repetidos uma vez, um por comando | exit 0 · V-13a (21,2 s), `project-context.spec.ts:3` (9,2 s) e `:45` (4,0 s) | ✅ |
| 9 mutações em memória, sem alterar o código | as 9 sobreviveram: os testes continuaram verdes (I-10 e I-11) | ❌ |
| Sondas com pastas temporárias e com este repositório | reproduziram B-1, I-1 a I-8 e M-1 | ❌ |
| `scan_diff.py --worktree --max-lines 100` | arquivos longos conferidos (M-2); nenhum teste desativado | — |

**Classificação dos e2e: os três são instáveis.** Na rodada em lote, a V-13a esgotou os 30 s do teste. Pelo trace, a página do menu levou 8,7 s com o servidor frio, e o pedido de geração só saiu cerca de 2 s antes do limite. Não há sinal de defeito no produto, mas a espera do teste tem um defeito próprio (I-12). Os dois E2E-002 falharam no `toHaveURL` de 5 s, como já registrado na 09.3.

**Não executado:** a suíte completa, que é da etapa de Regressão, e o e2e completo, que roda na branch base. Nenhuma CLI real de Claude ou Codex foi chamada.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, 006, 007 | ✅ | menu em `ShellNav.tsx`; V-01o, V-11a, V-13a |
| REQ-002 | 🟡 | rule que é link para dentro do projeto não aparece (I-7) |
| REQ-003 | 🟡 | descrição sai do título (I-6) e sem máscara (B-1); nome de rule errado (I-5) |
| REQ-004 | ✅ | `projectGuideCatalog.ts:37`; V-01f |
| REQ-005 | 🔀 | rules diferentes recebem "Existe outra versão" (I-5) |
| REQ-010, 011, 013 a 016 | ✅ | `comprehensionRequests.ts`; V-05l a V-05x, V-09h |
| REQ-012 | 🟡 | certo para texto (V-05m); ilustração devolve o pedido errado (M-1) |
| REQ-020 a 023, 025, 027 | ✅ | V-04r, V-10a a V-10l, V-01m |
| REQ-024 | 🟡 | V-10f prova a tela; regra com condição inexistente é aceita (I-8) |
| REQ-026 | 🔀 | relação ligada ao arquivo errado (I-4) |
| REQ-030 a 032, 034, 035 | ✅ | `verifyUnits.ts`; V-04g a V-04q, V-10b, V-11g |
| REQ-033 | 🟡 | implementado; nenhum teste do núcleo prova o número (I-10) |
| REQ-036 | 🔀 | lista com itens lidos, repetidos e inexistentes, e sem os que faltam (I-3) |
| REQ-040 a 043 | ✅ | V-06a a V-06i |
| REQ-050 a 054 | ✅ | V-07i a V-07m, V-10l, V-11l |
| REQ-060 a 062 | ✅ | V-08a a V-08c |
| Regra 7.1: lido junto | ❌ | lê fora da pasta da skill (I-2) |
| Regra 7.1: segredos | ❌ | B-1 e I-1 |
| Regras 7.2 a 7.5 | ✅ | `skillHumanProfiles.ts`; V-11o; V-05p |
| B-01, B-02, B-04, B-05, B-06, B-08 a B-10 | ✅ | V-11q, V-01i, V-05n, V-04j, V-11i, V-06d, V-07l |
| B-03 | 🔀 | a descrição não vem do primeiro parágrafo (I-6) |
| B-07 | 🟡 | implementado; o limite exato de 10 min não é provado (I-10) |
| Seção 9, não muda | ✅ | argumentos com contexto iguais (V-09f, V-09g); `MAX_WORKER_SLOTS` e `WORK_KINDS` sem mudança; V-09i |
| NFR-01, 02, 04, 05 | ✅ | V-14a, V-05x, teste do gateway de imagem, V-10f, V-10h |
| NFR-03 | 🟡 | implementado em `comprehensionClaim.ts:13`; retirar a checagem não derruba teste (I-10) |
| DEC-01 a DEC-06, DEC-08 | ✅ | `comprehension` não importa `skill-human` na API nem no web; nenhuma dependência nova |
| DEC-07 | 🟡 | relações calculadas, mas com destino errado (I-4) |
| Seções 14 e 20 | ✅ | migration 0076, rollback e journal; V-12a a V-12c |
| §21, instruções com exemplos | ❌ | as instruções do agente não têm exemplo (I-9) |
| Fora de escopo | ✅ | nada do excluído foi encontrado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md:5`) | ✅ | nenhum adicionado |
| Até 100 linhas por `.ts` (`code-standards.md:37`) | ❌ | dois arquivos de teste passaram do limite neste trabalho (M-2) |
| Até 3 parâmetros (`code-standards.md:152`) | ❌ | cinco funções (M-2) |
| Constantes nomeadas (`code-standards.md:221`) | ❌ | `0.2` em `verifyUnits.ts:21` (M-2) |
| Camadas (`layered-backend`) e fronteira tRPC (`trpc-nextjs`) | ✅ | contratos em `application/`, implementação em `infra/` |
| Estrutura do frontend (`nextjs-folder-structure`) | ✅ | rotas finas; `features/comprehension` separada de `features/skill-human` |
| `.agents/rules` igual a `.claude/rules` (`AGENTS.md`) | ✅ | sem diferença |
| Localizadores e independência dos e2e (`e2e-testing.md`) | 🟡 | localizador ambíguo e limpeza que não roda na falha (I-12) |

## Achados

Caminhos relativos a `packages/api`, salvo indicação.

### B-1 (Bloqueante) — Segredo aparece sem máscara no nome e na descrição · task_03 · 03.2 e 03.3
- **Onde:**
  - `src/application/services/skill-human/projectGuideCatalog.ts:25` — `const text = read.kind === "content" ? read.content : ""`
  - `src/application/services/skill-human/projectGuideCatalog.ts:28` — `guideName(entry, text)` e `guideDescription(entry, text)`
- **Contra:** regra 7.1 e §18 ("antes de gravar, mostrar ou enviar à IA"); V-02h ("o valor não aparece em nenhum campo do retorno").
- **Problema:** a máscara cobre só o conteúdo dos arquivos. O nome e a descrição saem do texto original e vão para a lista e a página. Reproduzido: uma skill com `password = "abc123"` e um token `ghp_…` no cabeçalho devolveu os dois na descrição.
- **Correção esperada:** nome e descrição calculados do texto já mascarado.
- **Teste de regressão:** em `test/skill-human-catalog.test.ts`, um segredo na descrição do cabeçalho, outro no nome e outro no primeiro parágrafo; nenhum valor aparece em `JSON.stringify` dos itens.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts` → passa com o caso novo, que falha sem a correção.

### I-1 (Importante) — A máscara não reconhece nomes comuns de senha e altera código sem segredo · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/secretMask.ts:4` — `ASSIGNED_SECRET`
- **Contra:** regra 7.1 ("senha atribuída"); task_03, detalhe "Segredos" ("valor literal atribuído a nome de senha, segredo ou token").
- **Problema:** passam sem máscara `DB_PASSWORD=hunter2xyz`, `"password": "abc123"`, `senha = "abc123"`, `clientSecret: "abc123"` e `API_TOKEN="abc123"`. Ao contrário, `token: string;` vira `token: [segredo removido];`. A §18 aceita que a máscara não cubra tudo, mas estes são os formatos usuais de `.env`, JSON e código.
- **Correção esperada:** mascarar valores atribuídos a nomes com prefixo, em camelCase, entre aspas e em português. Manter `process.env.X`, prosa e anotações de tipo.
- **Teste de regressão:** os cinco formatos e os três casos preservados em `secretMask.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts` → passa.

### I-2 (Importante) — A skill lê arquivos fora da própria pasta · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:42` — `isAllowedReference` compara o caminho já resolvido com `../`
  - `src/application/services/skill-human/citedReferences.ts:25` — `/caminho` e `../` viram caminhos do projeto
- **Contra:** regra 7.1 ("arquivos `.md` e `.txt` da pasta da skill citados no `SKILL.md`").
- **Problema:** `../b/SKILL.md` e `/docs/z.md` entram na fonte e são enviados à IA. Neste repositório, `quick-commit` leva `git-workflow/SKILL.md`. Isso muda o hash, gasta o limite de 200 KB e mistura regras de outra skill na experiência.
- **Correção esperada:** numa skill, só entram arquivos dentro da pasta do `SKILL.md`. Os outros vão para `unread`, com o motivo de I-3.
- **Teste de regressão:** skill que cita `../b/SKILL.md` e `/docs/z.md`, ambos existentes; `files` traz só o principal.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts` → passa.

### I-3 (Importante) — A lista de referências não lidas está errada · task_03 · 03.2
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:38` — segundo nível sem descartar lidos nem repetidos
  - `src/application/services/skill-human/guideBundle.ts:33` — `missing` para arquivo citado pelo caminho do projeto
  - `src/application/services/skill-human/citedReferences.ts:17` — `@` reconhecido no meio de palavras e em código
  - `src/application/services/skill-human/citedReferences.ts:20` — só reconhece links para `.md` e `.txt`
  - `src/application/services/skill-human/citedReferences.ts:21` — o mesmo em trechos de código
  - `apps/web/src/features/comprehension/comprehensionCopy.ts:18` — textos dos motivos
- **Contra:** REQ-036; V-02g.
- **Problema:**
  - Arquivos já lidos, como o próprio `SKILL.md`, aparecem como "referência de segundo nível", às vezes repetidos.
  - `scripts/x.py` citado por uma skill nunca aparece como `unsupported`.
  - Em `apps/web/AGENTS.md`, `shadcn@latest`, `@theme`, `@custom-variant` e `@/lib/utils` aparecem como arquivos não lidos.
  - `AGENTS.md` citado por uma skill aparece como "arquivo não encontrado", embora exista no projeto.
- **Correção esperada:** cada referência não lida aparece uma vez, com o motivo verdadeiro. Arquivos lidos não aparecem. `@` só vale como importação no início de palavra e fora de código. Arquivo do projeto fora da pasta da skill ganha um motivo próprio, com o texto "está fora da pasta da skill".
- **Teste de regressão:** um caso para cada um dos quatro problemas em `test/skill-human-bundle.test.ts` e o texto do motivo novo em `FidelityReport.test.tsx`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts` e `pnpm --dir apps/web exec vitest run src/features/comprehension/components/FidelityReport.test.tsx` → passam.

### I-4 (Importante) — Relações apontam para o arquivo errado · task_03 · 03.4
- **Onde:**
  - `src/application/services/skill-human/guideRelations.ts:23` — `@` reconhecido em qualquer posição
  - `src/application/services/skill-human/guideRelations.ts:29` — comparação por trecho, sem resolver o caminho
- **Contra:** REQ-026, DEC-07 e o risco "relação inventada" da V-03.
- **Problema:** `@AGENTS.md` em `apps/web/CLAUDE.md` liga ao `AGENTS.md` da raiz, e não ao `apps/web/AGENTS.md`. Uma citação de `apps/web/AGENTS.md` também liga à raiz, porque o fim do caminho coincide. Os dois casos ocorrem neste repositório.
- **Correção esperada:** caminhos resolvidos primeiro a partir do arquivo que cita e, em links e código, também da raiz do projeto, sempre com igualdade exata. Nomes de skill e de rule seguem reconhecidos por inteiro.
- **Teste de regressão:** com instruções na raiz e em `apps/web`, `@AGENTS.md` em `apps/web/CLAUDE.md` gera uma única relação, com `apps/web/AGENTS.md`; o trecho `apps/web/AGENTS.md` não liga à raiz.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` → passa.

### I-5 (Importante) — Nome de rule errado e aviso falso de outra versão · task_03 · 03.3
- **Onde:**
  - `src/application/services/skill-human/guideIdentity.ts:8` — usa a pasta "avó" do arquivo
  - `test/skill-human-catalog.test.ts:40` — espera `rules/binary` e `rules/empty`
  - `test/skill-human-list.test.ts:32` — espera `rules/padrao`
  - `apps/web/src/features/comprehension/components/ComprehensionPanel.test.tsx:17` — usa `rules/padrao`
  - `apps/web/src/features/comprehension/components/ComprehensionPanel.test.tsx:23` — usa `rules/padrao`
- **Contra:** premissa "Nome de rule é o caminho dentro da pasta de rules, sem `.md`" da task_03; REQ-005.
- **Problema:** `code-standards` aparece como `rules/code-standards`. Já `.agents/rules/a/api/rest.md` e `.agents/rules/b/api/rest.md` recebem o mesmo nome, `api/rest`, e o aviso "Existe outra versão", embora sejam rules distintas.
- **Correção esperada:** nome relativo a `.agents/rules` ou `.claude/rules`: `code-standards`, `a/api/rest`, `b/api/rest`.
- **Teste de regressão:** as duas rules acima ficam sem `otherVersions`; os testes citados passam a esperar o nome certo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts test/skill-human-list.test.ts` → passa.

### I-6 (Importante) — A descrição mostra o título, não o primeiro parágrafo · task_03 · 03.3
- **Onde:**
  - `src/application/services/skill-human/guideIdentity.ts:19` — `firstParagraph` remove só o `#` e aceita o título
  - `test/skill-human-catalog.test.ts:31` — espera "Human name", o título
- **Contra:** B-03 e V-01h ("descrição do primeiro parágrafo").
- **Problema:** rules e instruções sem cabeçalho mostram o título no lugar da descrição, e o teste fixa esse desvio.
- **Correção esperada:** pular os títulos e usar o primeiro parágrafo de texto.
- **Teste de regressão:** o caso existente passa a esperar "The first paragraph explains it."; arquivo só com título mostra "Sem descrição.".
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts` → passa.

### I-7 (Importante) — Rule que é link para um arquivo do projeto não é listada · task_03 · 03.1
- **Onde:**
  - `src/infra/skill-human/fsGuideFolderReader.ts:48` — `child.isFile()` é falso para link simbólico
- **Contra:** REQ-002; task_03, detalhe "Rules e skills" ("Um link simbólico para dentro do projeto vale").
- **Problema:** `.agents/rules/linked.md`, link para `docs/shared.md`, some da lista sem aviso.
- **Correção esperada:** link para arquivo `.md` dentro do projeto aparece; link para fora continua oculto.
- **Teste de regressão:** os dois links em `test/skill-human-discovery.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-discovery.test.ts` → passa.

### I-8 (Importante) — Simulação aceita regra com condição inexistente · task_01 · 01.2 e 01.4
- **Onde:**
  - `src/application/comprehension/pruneBlocks.ts:39` — filtra só por afirmações
  - `src/application/comprehension/experienceSchema.ts:25` — confere só as afirmações da regra
- **Contra:** task_01, detalhe "Poda" ("O bloco some quando fica […] com estrutura quebrada: […] regra que cita condição inexistente"); REQ-024.
- **Problema:** a regra é gravada e nunca é atendida. A pessoa escolhe a condição e vê a consequência padrão, que pode ser a errada.
- **Correção esperada:** a simulação some na poda quando uma regra cita condição ou opção inexistente.
- **Teste de regressão:** um caso com condição e outro com opção inexistente em `pruneBlocks.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension/pruneBlocks.test.ts` → passa.

### I-9 (Importante) — Instruções do agente sem formato e sem exemplos · task_04 · 04.3
- **Onde:**
  - `resources/agents/skill-human/SKILL.md:3`
  - `resources/agents/skill-human/SKILL.md:5`
  - `resources/agents/skill-human/rules.md:5`
- **Contra:** task_04, detalhe "`rules.md` e `SKILL.md`" ("formato exato da saída, exemplos de cada natureza"); §21 ("instruções com exemplos").
- **Problema:** as instruções não dizem o que significam os valores de `basis` e `force`, que `role` usa os ids do perfil, nem os limites de itens. Um valor trocado passa pelo schema com a natureza errada, e o exemplo era a mitigação da spec para esse risco.
- **Correção esperada:** explicar os campos, os limites da §15 e os ids de papel, com um exemplo curto de cada natureza (`explicit`, `interpretation`, `inference`, `hypothetical`, `undefined`).
- **Teste de regressão:** em `src/infra/agents/agentInstructions.test.ts`, as instruções carregadas para `skill_human` contêm os cinco valores de natureza e os quatro de força.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/agents/agentInstructions.test.ts` → passa.

### I-10 (Importante) — Testes atribuídos do núcleo e da fila ausentes ou incompletos · task_01, task_02, task_04
- **Onde:**
  - `src/application/comprehension/experienceSchema.test.ts:8` — V-04c: retirar os limites de nós, condições, regras, blocos ou o de 600 caracteres não derruba teste
  - `src/application/comprehension/experienceSchema.test.ts:8` — V-04e: chave de ilustração repetida não é testada
  - `src/application/comprehension/experienceSchema.test.ts:15` — V-04d: confere só a raiz, não os objetos internos
  - `src/application/comprehension/verifyUnits.test.ts:9` — V-04f: `discardedUnits` fixo em 0 não derruba teste
  - `src/application/comprehension/verifyUnits.test.ts:22` — V-04l: falta a afirmação com um trecho certo e outro inexistente
  - `src/application/comprehension/pruneBlocks.test.ts:13` — V-04n: simulação que perde só o `fallback` não é testada
  - `test/comprehension-claim.test.ts:11` — V-09a: há um só texto na fila; retirar a checagem de máquina ocupada não derruba teste
  - `test/comprehension-worker-recovery.test.ts:54` — V-05e: trocar 10 min por 5 min não derruba teste; falta 9 min 59 s
  - `test/comprehension-dao.test.ts:10` — V-05c: faltam os cinco estados em uma consulta
  - `test/comprehension-migration.test.ts:20` — V-12d: sem linha de imagem
  - `src/infra/comprehension/localComprehensionTextGateway.test.ts:1` — V-05i, V-05j e V-05k usam runner substituto, não a CLI falsa; os testes de worker cobrem parte dos motivos com a CLI falsa
- **Contra:** "Testes atribuídos" das tasks 01, 02 e 04; REQ-033, NFR-03, B-07.
- **Problema:** o código está certo hoje, mas oito das nove mutações atingem estes pontos e os testes continuam verdes. Uma regressão em limites, consumo por máquina ou contagem de descartes passaria.
- **Correção esperada:** cada caso escrito como na tarefa, com os valores da spec.
- **Teste de regressão:** os próprios casos. Cada um deve falhar quando a regra correspondente é retirada.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/comprehension src/infra/comprehension` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-claim.test.ts test/comprehension-worker-recovery.test.ts test/comprehension-dao.test.ts test/comprehension-migration.test.ts` → passam.

### I-11 (Importante) — Testes atribuídos da leitura dos guias ausentes · task_03
- **Onde:**
  - `test/skill-human-bundle.test.ts:23` — V-02d: falta o principal com exatamente 200 KB
  - `test/skill-human-bundle.test.ts:23` — V-02e: falta 150 KB com 40 KB e 30 KB; retirar o limite total não derruba teste
  - `test/skill-human-bundle.test.ts:36` — V-02g: só testa instrução, não `scripts/x.py` em skill
  - `test/skill-human-discovery.test.ts:10` — V-01c: faltam a instrução rastreada e já apagada e `apps/web/.claude/CLAUDE.md`
  - `test/skill-human-discovery.test.ts:37` — V-01e: faltam rule que é link para fora e skill que é link para dentro
  - `src/application/services/skill-human/skillHumanProfiles.test.ts:13` — a exceção `|| profile.id === "rule"` aceita a rule sem a orientação de interação
- **Contra:** "Testes atribuídos" da task_03; regra 7.1; detalhe "Orientação dos perfis".
- **Problema:** foi por estas lacunas que I-3 e I-7 passaram.
- **Correção esperada:** os casos escritos como na tarefa. No perfil de rule, a orientação pede interação quando houver condição, e a exceção do teste sai.
- **Teste de regressão:** os próprios casos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts test/skill-human-discovery.test.ts` e `pnpm --dir packages/api exec vitest run src/application/services/skill-human/skillHumanProfiles.test.ts` → passam.

### I-12 (Importante) — A jornada V-13a não espera a geração terminar · task_09 · 09.2
- **Onde:**
  - `apps/web/e2e/skill-human.spec.ts:49` — `getByRole("region", { name: "Experiência" })`
  - `apps/web/e2e/skill-human.spec.ts:54` — `clone.cleanup()` só roda quando o teste passa
- **Contra:** V-13a ("espera a experiência sem recarregar"); `.agents/rules/e2e-testing.md`, seção 2.
- **Problema:** o nome também casa com a região "Estado e ações da experiência", já visível antes de gerar. A espera de 15 s termina na hora, e a falha aparece depois, em outro passo e com mensagem enganosa. Quando o teste falha, a pasta temporária fica no disco.
- **Correção esperada:** localizador com `exact: true` e limpeza que roda também na falha. Não aumente o limite de tempo do teste; o `AGENTS.md` proíbe.
- **Teste de regressão:** o próprio V-13a.
- **Conferência:** `grep -n 'name: "Experiência", exact: true' apps/web/e2e/skill-human.spec.ts` → uma linha; `pnpm --dir apps/web test:e2e skill-human.spec.ts` → passa.

### M-1 (Menor) — Refazer uma ilustração pode devolver o pedido de outra · task_02 · 02.2
- **Onde:**
  - `src/infra/database/dao/comprehension/comprehensionEnqueue.ts:22` — o filtro não inclui `illustrationKey`
- **Contra:** REQ-012.
- **Problema:** com "a" e "b" em andamento, pedir "b" de novo devolve o pedido de "a". Nenhum pedido se perde e a tela relê o estado, por isso o efeito é pequeno.
- **Correção esperada:** filtrar também pela chave da ilustração.
- **Teste de regressão:** "a" e "b" na fila; o novo pedido de "b" devolve o id de "b".
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-dao.test.ts` → passa.

### M-2 (Menor) — Limites de parâmetros, de linhas e número sem nome
- **Onde:**
  - `src/application/services/skill-human/guideBundle.ts:11` — 4 parâmetros
  - `src/application/services/skill-human/guideBundle.ts:26` — 7 parâmetros
  - `src/application/comprehension/experienceSchema.ts:22` — 4 parâmetros
  - `src/infra/database/dao/comprehension/comprehensionSettlement.ts:39` — 4 parâmetros
  - `src/application/services/skill-human/guideRelations.test.ts:5` — 5 parâmetros
  - `src/application/comprehension/verifyUnits.ts:21` — `0.2`
  - `test/comprehension-requests.test.ts:1` — 106 linhas
  - `src/infra/agents/claudeCodeRunner.test.ts:1` — de 91 para 102 linhas
- **Contra:** `.agents/rules/code-standards.md:37`, `:152` e `:221`.
- **Problema:** foge do padrão do projeto; não muda o comportamento.
- **Correção esperada:** objetos de parâmetros, constante nomeada e testes divididos, sem perder casos.
- **Teste de regressão:** não se aplica.
- **Conferência:** `wc -l packages/api/test/comprehension-requests.test.ts packages/api/src/infra/agents/claudeCodeRunner.test.ts` → até 100 cada; `grep -n "> 0.2" packages/api/src/application/comprehension/verifyUnits.ts` → nenhuma saída; `grep -nE "function (guideBundle|readReference|checkReferences|insertIllustrationRequest|item)\(" -r packages/api/src` → até 3 parâmetros em cada.

### M-3 (Menor) — Código sem uso e recuo errado
- **Onde:**
  - `src/application/services/skill-human/guideFolderReader.ts:5` — `listGuideEntries` sem uso
  - `src/application/services/skill-human/projectGuideSource.ts:51` — `profileForGuide` sem uso
  - `src/infra/comprehension/codexComprehensionImageGateway.ts:4` — importação `AgentRunError` sem uso
  - `src/application/services/skill-human/citedReferences.ts:1` — importação `dirname` sem uso
  - `src/application/comprehension/sourceSections.ts:13` — recuo
  - `src/application/comprehension/sourceSections.ts:14` — recuo
- **Contra:** clareza; nenhuma tarefa pede estas funções.
- **Problema:** sobra de implementação.
- **Correção esperada:** remover o que não é usado e acertar o recuo.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -rn "listGuideEntries\|profileForGuide" packages/api/src packages/api/test` → nenhuma saída; `pnpm --dir packages/api typecheck` → exit 0.

## O que depende de você
- **Verificação manual, depois das correções:** gere com o Claude e o Codex reais a experiência de `spec-conformance`, `code-standards` e `AGENTS.md`. Confira se o schema é aceito, se a explicação é fiel e se as ilustrações ajudam. Os testes usam CLIs falsas e não provam isso.
- **Verificação manual:** compare o consumo da sua assinatura antes e depois de uma geração com duas ilustrações.

## Falhas preexistentes
Nenhuma comprovada. Os dois E2E-002 de `project-context.spec.ts` são instáveis em lote e passam sozinhos; não os comparei com a branch base.

## Divergências entre o relatório do implementador e a evidência
- **task_01 a task_04 `completed` com os testes atribuídos** → faltam casos (I-10 e I-11).
- **task_03, 03.3: descrição do primeiro parágrafo e nome da rule** → o código usa o título e outra pasta, e os testes foram escritos para aceitar isso (I-5 e I-6).
- **task_04, 04.3: instruções com exemplos** → não há exemplos (I-9).
- **task_09, 09.3: V-13a passou no lote** → aqui falhou por tempo no lote e passou sozinha; a espera pela geração não funciona (I-12).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, I-1 | task_03 | — |
| 2 | backend | high | I-2, I-3, I-4, I-5, I-6, I-7, I-11 | task_03 | 1 |
| 3 | backend | medium | I-8, I-9, I-10, M-1 | task_01, task_02, task_04 | — |
| 4 | refactor | low | I-12, M-2, M-3 | task_01 a task_05, task_09 | 2 e 3 |

**Podem rodar em paralelo:** 1 e 3, ou 2 e 3 (arquivos disjuntos).

### Lote 1 — Segredos nunca visíveis · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-001.md` (B-1 e I-1), `AGENTS.md` e `.agents/rules/code-standards.md`. Caminhos relativos a `packages/api`.
> 1. **B-1** (task_03 · 03.2 e 03.3) — `src/application/services/skill-human/projectGuideCatalog.ts`: calcule nome e descrição do texto já mascarado (regra 7.1, §18, V-02h). Teste em `test/skill-human-catalog.test.ts`: segredos no nome, na descrição do cabeçalho e no primeiro parágrafo não aparecem em nenhum campo dos itens. Veja o teste falhar antes de corrigir.
> 2. **I-1** (task_03 · 03.2) — `src/application/services/skill-human/secretMask.ts`: mascare `DB_PASSWORD=hunter2xyz`, `"password": "abc123"`, `senha = "abc123"`, `clientSecret: "abc123"` e `API_TOKEN="abc123"`; mantenha `password: process.env.X`, a palavra "senha" em prosa e `token: string;`. Teste todos em `secretMask.test.ts`.
>
> Restrições: sem comentários, `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros, sem dependência nova. Não rode suíte completa nem e2e.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts`, `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-001.md`.

### Lote 2 — Leitura fiel dos guias · backend · high

> Depois do lote 1. Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-001.md` (I-2 a I-7 e I-11), a regra 7.1 da spec, os detalhes da `task_03.md` e `.agents/rules/code-standards.md`. Caminhos relativos a `packages/api`; SH = `src/application/services/skill-human`.
> 1. **I-2** (03.2) — `SH/guideBundle.ts`, `SH/citedReferences.ts`: uma skill só lê `.md` e `.txt` dentro da própria pasta. Teste com `../b/SKILL.md` e `/docs/z.md` existentes.
> 2. **I-3** (03.2) — os mesmos arquivos e `apps/web/src/features/comprehension/comprehensionCopy.ts`: cada referência não lida aparece uma vez, com o motivo verdadeiro; lidos não aparecem; `scripts/x.py` em skill é `unsupported`; `@` só vale no início de palavra e fora de código; arquivo do projeto fora da pasta da skill ganha motivo próprio, "está fora da pasta da skill" (REQ-036).
> 3. **I-4** (03.4) — `SH/guideRelations.ts`: resolva o caminho a partir do arquivo que cita e, em links e código, também da raiz; compare por igualdade. `@AGENTS.md` em `apps/web/CLAUDE.md` liga só a `apps/web/AGENTS.md` (REQ-026).
> 4. **I-5** (03.3) — `SH/guideIdentity.ts`: nome da rule relativo à pasta `rules`. Atualize `test/skill-human-catalog.test.ts`, `test/skill-human-list.test.ts` e `apps/web/src/features/comprehension/components/ComprehensionPanel.test.tsx`. `a/api/rest` e `b/api/rest` não são versões uma da outra.
> 5. **I-6** (03.3) — `SH/guideIdentity.ts`: a descrição pula títulos e usa o primeiro parágrafo (B-03). Corrija a linha 31 de `test/skill-human-catalog.test.ts`.
> 6. **I-7** (03.1) — `src/infra/skill-human/fsGuideFolderReader.ts`: liste rule que é link para `.md` dentro do projeto; link para fora continua oculto.
> 7. **I-11** (task_03) — complete V-01c, V-01e, V-02d, V-02e e V-02g como descritos na tarefa. Em `SH/skillHumanProfiles.ts`, a orientação da rule pede interação quando houver condição, e o teste perde a exceção.
>
> Restrições: nome e descrição continuam saindo do texto mascarado (lote 1); `comprehension` não importa `skill-human`; sem comentários, `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros. Não rode suíte completa nem e2e.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/skill-human`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts test/skill-human-catalog.test.ts test/skill-human-discovery.test.ts test/skill-human-list.test.ts test/skill-human-source.test.ts`, `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/skill-human`, `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-001.md`.

### Lote 3 — Núcleo, instruções do agente e provas que faltam · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/skill-human/reviews/review-001.md` (I-8, I-9, I-10 e M-1), os "Testes atribuídos" de `task_01.md`, `task_02.md` e `task_04.md` e a skill `software-testing`. Caminhos relativos a `packages/api`.
> 1. **I-8** (task_01 · 01.4) — `src/application/comprehension/pruneBlocks.ts`: a simulação some quando uma regra cita condição ou opção inexistente. Teste os dois casos em `pruneBlocks.test.ts`.
> 2. **I-9** (task_04 · 04.3) — `resources/agents/skill-human/SKILL.md` e `rules.md`: explique `basis`, `force`, `role` e os limites da §15, com um exemplo curto de cada natureza. Teste em `src/infra/agents/agentInstructions.test.ts`.
> 3. **M-1** (task_02 · 02.2) — `src/infra/database/dao/comprehension/comprehensionEnqueue.ts`: inclua a chave da ilustração no filtro do pedido ativo. Teste em `test/comprehension-dao.test.ts`.
> 4. **I-10** (task_01, task_02, task_04) — complete V-04c, V-04d, V-04e, V-04f, V-04l, V-04n, V-05c, V-05e, V-05i, V-05j, V-05k, V-09a e V-12d nos arquivos listados no achado. Confira cada caso retirando por um momento a regra correspondente: o teste precisa falhar. Restaure o código em seguida.
>
> Restrições: valores esperados vindos da spec; relógio injetado; sem comentários; `.ts` até 100 linhas, criando arquivos de teste novos quando preciso. Não rode suíte completa nem e2e.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/comprehension src/infra/comprehension src/infra/agents/agentInstructions.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-claim.test.ts test/comprehension-dao.test.ts test/comprehension-migration.test.ts test/comprehension-worker-recovery.test.ts`, mais os arquivos de teste que criar, e `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-001.md`.

### Lote 4 — Espera do e2e e padrões de código · refactor · low

> Depois dos lotes 2 e 3. Corrija, nesta ordem, sem mudar o comportamento do produto. Leia antes `docs/specs/skill-human/reviews/review-001.md` (I-12, M-2 e M-3), `.agents/rules/code-standards.md` e `.agents/rules/e2e-testing.md`.
> 1. **I-12** (task_09 · 09.2) — `apps/web/e2e/skill-human.spec.ts`: use `exact: true` na região "Experiência" e faça a limpeza da pasta rodar também quando o teste falha. Não aumente o limite de tempo do teste.
> 2. **M-2** — nos oito locais do achado: objeto de parâmetros onde houver mais de 3, constante para `0.2` e os dois arquivos de teste divididos até 100 linhas, sem perder casos.
> 3. **M-3** — remova `listGuideEntries`, `profileForGuide` e as importações `AgentRunError` e `dirname` sem uso; acerte o recuo de `packages/api/src/application/comprehension/sourceSections.ts:13-14`.
>
> Restrições: sem comentários e sem dependência nova. Não rode suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/skill-human src/infra/comprehension src/infra/agents`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-requests.test.ts test/comprehension-settlement.test.ts test/skill-human-bundle.test.ts` (inclua os arquivos resultantes da divisão), `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint`. Por último, sozinho: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e skill-human.spec.ts`. Registre as correções em `docs/specs/skill-human/reviews/correcoes-001.md`.
