---
status: completed
title: Fonte do Skill Human — leitura da pasta local
type: backend
complexity: high
---

# Task 03: Fonte do Skill Human — leitura da pasta local

## Visão geral
Lê a pasta local da pessoa e a transforma em itens e fontes: descobre skills, rules e instruções, junta cópias idênticas, lê as referências, mascara segredos e calcula as relações. É o primeiro consumidor do núcleo, com a fonte `project-guide` e os três perfis.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-002: ler a pasta da própria pessoa nesta máquina e listar os itens da tabela 7.1.
- REQ-004 e REQ-005: juntar fontes idênticas de mesmo tipo e nome; separar as diferentes, com o aviso da outra versão.
- REQ-020 (perfis): os elementos procurados são os da tabela 7.2.
- REQ-026 (dados): itens que cada item cita e os que o citam, com a linha.
- REQ-036 (dados): referências citadas e não lidas, com o motivo.
- §7.1 completa: onde procurar, um nível de referência, 200 KB, 20 referências e máscara de segredos.
- B-02, B-03 e B-05.
- §18, Leitura: só caminhos dentro da pasta, com `realpath`; `ref` precisa constar no catálogo recém-lido.
- Não muda (§9): a validação da pasta em Configurações.

## Interfaces
- **Consome (task 01):** `ComprehensionSource`, `ComprehensionProfile`, `SourceBundle`, `Relation`, `UnreadReference`, `ComprehensionError`, `sourceHash`.
- **Consome (existente):** `FsCheckoutFileReader`, `runGit`, `ProjectAccessService.requireProject`, `VerifiedCheckoutReader.require`, `repositoryOf`, `readFrontmatter`.
- **Produz**, em `packages/api/src/application/services/skill-human/`:

```ts
type GuideType = "instruction" | "rule" | "skill";
type GuideItem = { ref: string; type: GuideType; name: string; description: string; paths: string[]; otherVersions: { ref: string; path: string }[]; bundle: SourceBundle; sourceHash: string | null };
interface GuideFolderReader { list(folder: string): Promise<GuideEntry[]>; read(folder: string, path: string): Promise<CheckoutRead> }
class ProjectGuideCatalog { items(folder: string): Promise<GuideItem[]> }
class ProjectGuideSource implements ComprehensionSource { type: "project-guide"; list(actor, projectId): Promise<GuideItem[]> }
```

  - `skillHumanProfiles.ts`: `SKILL_HUMAN_PROFILES: ComprehensionProfile[]`, com ids `skill`, `rule` e `instruction`.
  - `PROJECT_GUIDE_SOURCE_TYPE = "project-guide"`.

## Mini-tarefas

- [x] **03.1 — Descobrir os arquivos dos três grupos**
  - **Arquivos:** `src/application/services/skill-human/guideTypes.ts`, `guideFolderReader.ts` (criar), `src/infra/skill-human/fsGuideFolderReader.ts` (criar), `test/skill-human-support.ts`, `test/skill-human-discovery.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-discovery.test.ts` passa
- [x] **03.2 — Montar a fonte: referências, limites e segredos**
  - **Arquivos:** `src/application/services/skill-human/citedReferences.ts`, `guideBundle.ts`, `secretMask.ts`, `secretMask.test.ts` (criar), `test/skill-human-bundle.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e, V-02f, V-02g, V-02h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts` passam
- [x] **03.3 — Itens: nome, descrição, cópias iguais e versões diferentes**
  - **Arquivos:** `src/application/services/skill-human/guideIdentity.ts`, `projectGuideCatalog.ts` (criar), `test/skill-human-catalog.test.ts` (criar)
  - **Testes:** V-01f, V-01g, V-01h, V-01i, V-01j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts` passa
- [x] **03.4 — Relações entre itens**
  - **Arquivos:** `src/application/services/skill-human/guideRelations.ts`, `guideRelations.test.ts` (criar), `projectGuideCatalog.ts`
  - **Testes:** V-03a, V-03b, V-03c, V-03d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` passa
- [x] **03.5 — Fonte `project-guide` com acesso e os três perfis**
  - **Arquivos:** `src/application/services/skill-human/projectGuideSource.ts`, `skillHumanProfiles.ts`, `skillHumanProfiles.test.ts` (criar), `test/skill-human-source.test.ts` (criar)
  - **Testes:** V-01k, V-01l, V-01m
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/skillHumanProfiles.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-source.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Instruções:** `git ls-files -z --cached --others --exclude-standard` com pathspecs para `CLAUDE.md` e `AGENTS.md`. Isso respeita o `.gitignore` e inclui arquivos ainda sem commit. Descarte o que já foi apagado do disco. Some, por leitura direta, os três nomes na raiz, mesmo ignorados.
- **Rules e skills:** só em `.claude/` e `.agents/` da raiz, por leitura direta, porque a pasta pode estar no `.gitignore`. Um link simbólico para dentro do projeto vale (`readdir` não o marca como pasta); para fora, não aparece.
- **Leitura:** `FsCheckoutFileReader` já limita a pasta com `realpath`. Ele aceita até 1 MB; o limite de 200 KB por fonte é daqui. O corte de `safePath` (`infra/github/scopedContextHelpers.ts`) recusa pastas com ponto e não serve.
- **Caminhos do pacote:** relativos à pasta do arquivo principal, que é sempre o primeiro de `files`. É isso que dá o mesmo hash às cópias em `.claude/` e `.agents/`.
- **Referências:** em instrução, `@caminho`; em skill, links e trechos de código que apontam para `.md` ou `.txt` da pasta da skill. O que foi citado e não foi lido vai para `unread` com um destes motivos: `outside`, `missing`, `unsupported`, `second_level`, `size_limit`, `count_limit`, `unreadable`.
- **Segredos:** a máscara roda na montagem, antes do hash, das relações e de qualquer retorno. Padrões: bloco de chave privada; tokens de GitHub, OpenAI, Anthropic, Slack, AWS, Google e Stripe; valor literal atribuído a nome de senha, segredo ou token.
- **Relações:** procure nomes e caminhos de outros itens em links, `@imports` e trechos de código. Citação ao próprio item não conta.
- **`resolve`:** `requireProject` → pasta verificada → catálogo → item pela `ref`. Sem pasta válida, lança `source_forbidden`; `ref` fora do catálogo, `source_missing`. O erro de projeto fora do alcance segue como está.
- **Orientação dos perfis (`guidance`):** texto em português com os elementos da 7.2, pedido de interação quando houver condição ou fluxo, e a regra de manter a força do original.

### Arquivos relevantes
- `src/application/services/projects/verifiedCheckoutReader.ts` e `localCheckoutService.ts`: pasta por pessoa e máquina.
- `src/application/services/tasks-set/frontmatter.ts`: cabeçalho YAML, com `null` quando inválido.
- `src/infra/terminal/gitCheckoutChangedFiles.ts`: leitura de saída do git com `-z`.
- `test/terminal-support.ts`: `gitClone`, `temporaryFolder` e `cleanupTerminalFolders`.

### Arquivos afetados
- Nenhum existente muda.

### Decisões relacionadas
- DEC-01, DEC-04 e DEC-07 (§17).

## Premissas
- **Nome de instrução é o caminho** (`apps/web/AGENTS.md`). Assim `AGENTS.md` da raiz e de uma subpasta não se juntam nem recebem o aviso de "outra versão": cada um vale para a sua pasta.
- **Nome de rule** é o caminho dentro da pasta de rules, sem `.md`. A descrição vem do cabeçalho ou, sem ele, do primeiro parágrafo.
- **`ref`** é o caminho do item em base64url. Num item com duas cópias vale o primeiro em ordem alfabética (`.agents/` antes de `.claude/`), e qualquer um dos caminhos é aceito. Se as cópias divergirem, o histórico fica com a de `.agents/`, e a outra começa como "Sem experiência".
- **Referências de segundo nível** citadas por uma referência lida aparecem em `unread`, com `second_level`.

## Testes atribuídos
- [ ] V-01a: pasta com 2 skills, 1 rule, `AGENTS.md` na raiz e em `apps/web` → 2 instruções, 1 rule e 2 skills, com os caminhos · leitor + pasta git real
- [ ] V-01b: `.claude/` listada no `.gitignore` → as skills dela aparecem; `dist/AGENTS.md` ignorado → não aparece · leitor + pasta git real
- [ ] V-01c: instrução nova sem commit e `apps/web/.claude/CLAUDE.md` → aparecem; instrução rastreada e já apagada do disco → não aparece · leitor + pasta git real
- [ ] V-01d: `.agents/rules/api/rest.md` → aparece; `.agents/rules/notas.txt` → não · leitor + pasta git real
- [ ] V-01e: rule que é link para fora do projeto → não é listada nem lida; skill que é link para outra pasta do projeto → aparece · leitor + pasta git real
- [ ] V-01f: `trpc-nextjs` idêntica em `.claude/` e `.agents/`, com a mesma referência → um item com os dois caminhos · catálogo + pasta real
- [ ] V-01g: a mesma skill com uma referência diferente → dois itens, cada um com o caminho da outra versão · catálogo + pasta real
- [ ] V-01h: skill sem cabeçalho e skill com YAML inválido → nome da pasta e descrição do primeiro parágrafo · catálogo + pasta real
- [ ] V-01i: arquivo vazio e arquivo com bytes nulos → listados com `empty` e `not_text`, sem hash · catálogo + pasta real
- [ ] V-01j: `AGENTS.md` da raiz e de `apps/web` com textos diferentes → dois itens sem aviso de outra versão · catálogo + pasta real
- [ ] V-01k: membro com pasta → `resolve` devolve a fonte; membro sem pasta → `source_forbidden`; pessoa sem o projeto → projeto indisponível · fonte + Postgres
- [ ] V-01l: `ref` de um arquivo que existe mas não é item (`package.json`) e de um item apagado → `source_missing` · fonte + Postgres
- [ ] V-01m: os três perfis → têm exatamente os elementos da tabela 7.2 · função pública
- [ ] V-02a: `SKILL.md` que cita `references/a.md` → o texto de `a.md` entra; `references/b.md`, não citado → não entra nem aparece em `unread` · montagem + arquivos reais
- [ ] V-02b: `a.md` cita `c.md` → `c.md` não é lido e aparece com `second_level` · montagem + arquivos reais
- [ ] V-02c: `CLAUDE.md` com `@AGENTS.md` → o texto importado entra; `@../fora.md` → `outside`, sem leitura · montagem + arquivos reais
- [ ] V-02d: principal com 200 KB → entra; com 1 byte a mais → `too_large`, sem texto · montagem + arquivos reais
- [ ] V-02e: principal de 150 KB com referências de 40 KB e de 30 KB → a primeira entra e a segunda vai para `size_limit` · montagem + arquivos reais
- [ ] V-02f: 21 referências citadas → 20 lidas e a 21ª com `count_limit` · montagem + arquivos reais
- [ ] V-02g: referência inexistente e `scripts/x.py` citado → `missing` e `unsupported` · montagem + arquivos reais
- [ ] V-02h: chave privada, `ghp_…` e `password = "abc123"` → `[segredo removido]`, e o valor não aparece em nenhum campo do retorno; `password: process.env.X` e a palavra "senha" em prosa ficam iguais · função pública
- [ ] V-03a: `AGENTS.md` cita `` `trpc-nextjs` `` → `AGENTS.md` traz "cita" e a skill traz "citado por" · função pública, sem dublê
- [ ] V-03b: citação na linha 42 → `line` é 42 nas duas direções · função pública, sem dublê
- [ ] V-03c: link Markdown, `@import` e trecho de código → três relações; o nome em texto corrido → nenhuma · função pública, sem dublê
- [ ] V-03d: item que cita o próprio nome, e nome que é parte de outro (`review` em `review-cycle`) → nenhuma relação · função pública, sem dublê

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Nenhum texto sai do catálogo sem passar pela máscara.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 03.1 · descoberta dos grupos com Git real; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-discovery.test.ts` passou (3 testes).
- 2026-12-24 · 03.2 · referências, limites e máscara; `pnpm --dir packages/api exec vitest run src/application/services/skill-human/secretMask.test.ts` passou (2 testes) e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-bundle.test.ts` passou (3 testes).
- 2026-12-24 · 03.3 · identidade, descrição, duplicatas e arquivos bloqueados; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-catalog.test.ts` passou (4 testes).
- 2026-12-24 · 03.4 · relações em ambas as direções; `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` passou (2 testes).
- 2026-12-24 · 03.5 · fonte autorizada e perfis; `pnpm --dir packages/api exec vitest run src/application/services/skill-human/skillHumanProfiles.test.ts` passou (1 teste), `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-source.test.ts` passou (2 testes) e `pnpm --dir packages/api typecheck` passou.
