---
status: completed
title: Fonte das instruções e perfis
type: backend
complexity: high
---

# Task 03: Fonte das instruções e perfis

## Visão geral
Faz cada instrução trazer junto as de mesmo nome que também valem ali, com o caminho de cada uma, sem mudar as relações da tela. Também troca a orientação única dos perfis por leitura, ensino e perguntas, e cria os cinco perfis dos documentos que ainda não têm entrada no produto.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-002 e B-01: instruções das pastas acima e abaixo, com os arquivos que cada uma importa, dentro do limite.
- REQ-060: oito perfis no mesmo motor.
- REQ-061: tipo sem entrada própria continua recusado no produto.
- §14, dados existentes: alterar uma instrução marca as que a trazem junto.
- Não muda (§9): as relações "Cita" e "Citado por" só com o arquivo do item e o que ele importa; lista de 100 itens em até 2 s; leitura presa à pasta e máscara de segredos (§18).

## Interfaces
- **Consome:** `GuideFolderReader.list`, `citedReferences`, `maskSecrets`, `sourceHash` (existentes).
- **Produz:**

```ts
type ComprehensionProfile = { id: string; roles: { id: string; label: string }[]; reading: string; teaching: string; questions: string[]; reportsState: boolean };
const DOCUMENT_PROFILES: ComprehensionProfile[]; // spec, task, review, qa, generic — application/comprehension/profiles/
const SKILL_HUMAN_PROFILES: ComprehensionProfile[]; // skill, rule, instruction
type GuideItem = /* atual */ & { ownFiles: SourceFile[] }; // o arquivo do item e o que ele importa
```

  - `bundle.files` das instruções usa o caminho a partir da raiz do projeto (`apps/web/AGENTS.md`). Skills e rules continuam com o caminho relativo à própria pasta.

## Mini-tarefas

- [x] **03.1 — Instruções das pastas acima e abaixo**
  - **Arquivos:** `src/application/services/skill-human/guideBundle.ts`, `projectGuideCatalog.ts`; `instructionScope.ts`, `instructionBundle.ts` (criar); `test/skill-human-instruction-scope.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-01g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts test/skill-human-bundle.test.ts test/skill-human-bundle-citations.test.ts` passa
- [x] **03.2 — Relações iguais às de hoje**
  - **Arquivos:** `src/application/services/skill-human/guideRelations.ts`, `guideRelations.test.ts`, `projectGuideCatalog.ts`; `test/skill-human-instruction-scope.test.ts`
  - **Testes:** V-01h, V-01i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts test/skill-human-catalog.test.ts test/skill-human-list.test.ts test/skill-human-source.test.ts` passam
- [x] **03.3 — Oito perfis**
  - **Arquivos:** `src/application/comprehension/comprehensionSource.ts`, `profiles/{specProfile,taskProfile,reviewProfile,qaProfile,genericProfile,index}.ts`, `profiles/profiles.test.ts` (criar), `services/skill-human/skillHumanProfiles.ts` e o teste, `src/infra/comprehensionComposition.ts`, `src/infra/comprehension/comprehensionPrompt.ts`; `test/comprehension-new-source.test.ts` e `localComprehensionTextGateway.test.ts` (formato do perfil)
  - **Testes:** V-10a, V-10b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/profiles src/application/services/skill-human src/infra/comprehension` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-new-source.test.ts test/comprehension-requests.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Escopo:** a pasta de uma instrução é a do arquivo; para `.claude/CLAUDE.md`, a que contém `.claude`. Entram as de mesmo nome cuja pasta é a mesma, está acima ou está abaixo. `packages/api/AGENTS.md` não entra em `apps/web/AGENTS.md`.
- **Ordem da §16:** a aberta e seus `@imports`; as de cima, da mais próxima à raiz; as de baixo, por caminho; cada uma com seus `@imports`. O limite corta nessa ordem, e o resto vai para `unread` com `count_limit` ou `size_limit`.
- **Lista única:** o catálogo já tem todas as entradas. Passe-a ao `guideBundle`; não releia a pasta por item, por causa do limite de 2 s.
- **Relações:** `guideRelations` passa a usar `ownFiles`. Como o caminho das instruções agora parte da raiz, não o junte de novo com a pasta do item.
- **Orientação dos perfis:** `reading` diz o que extrair; `teaching`, como ensinar aquele tipo (instrução: escopos e qual regra decide; spec: tela, critérios e cobertura; revisão: esperado × observado e severidade; QA: o que passou, falhou e não rodou). Sugira representações, nunca as obrigue: a mesma receita para todos é o que a G2 quer evitar.
- **`reportsState`:** falso em skill, rule e instrução; verdadeiro nos outros cinco.
- **Registro:** `createComprehensionRegistry` recebe os oito perfis e continua só com a fonte `project-guide`. É isso que recusa os tipos sem entrada.

### Arquivos relevantes
- `src/infra/skill-human/fsGuideFolderReader.ts`: já lista todas as instruções do projeto.
- `test/skill-human-support.ts`: pasta git temporária.

### Arquivos afetados
- `src/infra/comprehension/comprehensionPrompt.ts`: usa `reading` no lugar de `guidance` até a task 04.

### Decisões relacionadas
- DEC-01 da spec base: o núcleo não conhece skills; os cinco perfis novos ficam nele.

## Premissas
- **Caminho a partir da raiz nas instruções.** Duas instruções que trazem o mesmo conjunto de arquivos têm a mesma impressão digital e dividem a mesma experiência: neste repositório, gerar o `AGENTS.md` da raiz também deixa pronto o de `apps/web`. Em troca, uma instrução de subpasta sem outra de mesmo nome também passa a "A fonte mudou" uma vez, o que a §14 não previa.
- **O limite de 20 arquivos** continua contando além do arquivo aberto, como hoje.

## Testes atribuídos
- [ ] V-01a: `AGENTS.md` na raiz e em `apps/web`; abrir o da raiz → a fonte traz os dois, com `AGENTS.md` e `apps/web/AGENTS.md` · leitor + pasta git temporária
- [ ] V-01b: abrir o de `apps/web` → os mesmos dois arquivos, com o próprio em primeiro · leitor + pasta git temporária
- [ ] V-01c: `packages/api/AGENTS.md` e `CLAUDE.md` também existem → nenhum dos dois entra em `apps/web/AGENTS.md` · leitor + pasta git temporária
- [ ] V-01d: `CLAUDE.md` da raiz e de `apps/web`, cada um com `@AGENTS.md` → entram os quatro, cada import resolvido na pasta de quem importa · leitor + pasta git temporária
- [ ] V-01e: `CLAUDE.md` e `.claude/CLAUDE.md` na raiz → um traz o outro, e os dois alcançam `apps/web/CLAUDE.md` · leitor + pasta git temporária
- [ ] V-01f: soma acima de 200 KB e mais de 20 arquivos → a aberta e seus imports ficam; os cortados aparecem em referências não lidas com o motivo · leitor + pasta git temporária
- [ ] V-01g: segredo na instrução de outra pasta → mascarado; link simbólico para fora do projeto → não lido · leitor + pasta git temporária
- [ ] V-01h: `apps/web/AGENTS.md` cita uma skill; abrir o da raiz → a relação não aparece na raiz e continua em `apps/web`, com caminho e linha iguais aos de hoje · catálogo + pasta git temporária
- [ ] V-01i: alterar uma linha do `AGENTS.md` da raiz → a impressão digital das duas instruções muda; a das skills não · catálogo + pasta git temporária
- [ ] V-10a: registro do produto → os oito perfis, cada um com papéis, leitura, ensino e perguntas; só skill, rule e instrução sem situação · registro real
- [ ] V-10b: pedir geração de um tipo `spec` → "Tipo de documento desconhecido.", sem experiência nem pedido gravado · serviço + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Os testes existentes de relações passam sem mudar o resultado esperado; só a montagem dos dados pode mudar.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 03.1 · Escopo e bundle das instruções com imports, limites, máscara, caminho desde a raiz e testes temporários. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts test/skill-human-bundle.test.ts test/skill-human-bundle-citations.test.ts` — passou (3 arquivos, 16 testes). Alterei também `fsGuideFolderReader.ts`: a prova mostrou que o pathspec anterior não encontrava instruções aninhadas no fixture; agora `ls-files` lista e filtra os caminhos em segurança.

- 2026-12-25 · 03.2 · Relações agora usam `ownFiles`; catálogo, lista e fonte preservaram resultados. `pnpm --dir packages/api exec vitest run src/application/services/skill-human/guideRelations.test.ts` — passou (6 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-instruction-scope.test.ts test/skill-human-catalog.test.ts test/skill-human-list.test.ts test/skill-human-source.test.ts` — passou (4 arquivos, 18 testes).
- 2026-12-25 · 03.3 · Oito perfis com leitura, ensino, perguntas e configuração de situação; composição registra os oito sem adicionar fonte. Unitários passaram (6 arquivos, 23 testes); integração passou (2 arquivos, 8 testes); `pnpm --dir packages/api typecheck` — passou.
