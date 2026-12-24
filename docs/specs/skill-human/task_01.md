---
status: completed
title: Contratos do núcleo e conferência de fidelidade
type: backend
complexity: high
---

# Task 01: Contratos do núcleo e conferência de fidelidade

## Visão geral
Cria o núcleo `comprehension` como funções e tipos puros: o encaixe de fontes e perfis, o formato da experiência e a conferência que decide o que é fiel à fonte. Não há banco, agente nem tela. Todas as outras tarefas usam os nomes definidos aqui.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-030: cada afirmação DEVE ter uma natureza da tabela 7.3.
- REQ-032: afirmação com evidência que não existe literalmente na fonte DEVE ser descartada, junto com o que depender só dela.
- REQ-033: o número de afirmações descartadas DEVE constar do relatório.
- REQ-034: descarte acima de 20% das afirmações que exigem evidência DEVE falhar a geração.
- REQ-035: seções da fonte sem afirmação válida DEVEM ser listadas.
- REQ-060 (contrato): um novo tipo de documento entra só com o registro de fonte e perfil. A prova de ponta a ponta fica na task 06.
- B-06: com trecho repetido, vale a primeira ocorrência.
- DEC-01, DEC-02, DEC-03 e limites da §15.

## Interfaces
- **Consome:** `SessionPrincipal` (`packages/api/src/context.ts`), `zod` e `marked` (já instalados no pacote).
- **Produz**, em `packages/api/src/application/comprehension/`:
  - `comprehensionSource.ts`: `SourceFile = { path: string; text: string }`, `UnreadReference = { path: string; reason: string }`, `Relation = { direction: "cites" | "cited_by"; ref: string; type: string; title: string; path: string; line: number }`, `SourceBundle`, `ComprehensionSource`, `ComprehensionProfile` (spec §15). `SourceBundle` ganha `blocked: "too_large" | "empty" | "not_text" | null` (ver Premissas).
  - `comprehensionRegistry.ts`: `class ComprehensionRegistry { constructor(sources: ComprehensionSource[], profiles: ComprehensionProfile[]); source(type: string): ComprehensionSource; profile(id: string): ComprehensionProfile }`.
  - `comprehensionErrors.ts`: `class ComprehensionError extends Error { reason: ComprehensionErrorReason }`, com `source_unknown`, `source_forbidden`, `source_missing`, `source_too_large`, `source_empty`, `agent_settings_invalid`, `request_not_queued` e `experience_forbidden`; e o tipo `ComprehensionFailure` com os oito motivos de falha da §15.
  - `sourceHash.ts`: `sourceHash(files: SourceFile[]): string`.
  - `experienceContent.ts` e `experienceSchema.ts`: tipos `Unit`, `Block`, `ExperienceContent`, `CONTRACT_VERSION = 1`, `parseExperienceContent(value: unknown): ExperienceContent | null` e `experienceJsonSchema(): object`.
  - `experienceReport.ts`: `ExperienceReport = { requiredUnits: number; discardedUnits: number; missingRoles: string[]; uncovered: UncoveredSection[]; unread: UnreadReference[]; locations: Record<string, EvidenceLocation[]> }`, `EvidenceLocation = { path: string; start: number; end: number }`, `UncoveredSection = { path: string; heading: string; start: number; end: number }`.
  - `verifyExperience.ts`: `verifyExperience(input: { content: ExperienceContent; files: SourceFile[]; unread: UnreadReference[]; roles: string[] }): { kind: "accepted"; content: ExperienceContent; report: ExperienceReport } | { kind: "low_fidelity"; requiredUnits: number; discardedUnits: number } | { kind: "empty" }`.
- `packages/api/src/index.ts` exporta como tipo `ExperienceContent`, `ExperienceReport`, `Unit`, `Block` e `SourceFile`, para o web.

Formas que a spec cita e não detalha:

```ts
type FlowNode = { id: string; label: string; detail: string; inputs: string[]; outputs: string[]; unitIds: string[] };
type FlowEdge = { from: string; to: string; label: string | null };
type Condition = { id: string; label: string; options: { id: string; label: string }[] };
type Outcome = { title: string; detail: string; unitIds: string[] };
type SimulationRule = { id: string; when: { conditionId: string; optionId: string }[]; outcome: Outcome; unitIds: string[] };
type CodeLine = { text: string; note: string | null };
type Scenario = { title: string; verdict: "right" | "wrong" | "neutral"; body: string; code: { language: string; lines: CodeLine[] } | null; unitIds: string[] };
```

## Mini-tarefas

- [x] **01.1 — Encaixe: fonte, perfil, registro e hash da fonte**
  - **Arquivos:** `comprehensionSource.ts`, `comprehensionErrors.ts`, `comprehensionRegistry.ts`, `sourceHash.ts` (criar), `comprehensionRegistry.test.ts`, `sourceHash.test.ts` (criar)
  - **Testes:** V-04a, V-04b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/comprehensionRegistry.test.ts src/application/comprehension/sourceHash.test.ts` passa
- [x] **01.2 — Formato da experiência, limites e schema de saída aceito pelos dois agentes**
  - **Arquivos:** `experienceContent.ts`, `experienceSchema.ts`, `experienceReport.ts`, `experienceSchema.test.ts` (criar); `packages/api/src/index.ts`
  - **Testes:** V-04c, V-04d, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/experienceSchema.test.ts` passa
  - **Nota:** use `z.union`, não `z.discriminatedUnion`: no Zod 4 o segundo gera `oneOf`. Divida os blocos em um segundo arquivo se passar de 100 linhas.
- [x] **01.3 — Busca literal das evidências e regra dos 20%**
  - **Arquivos:** `locateExcerpt.ts`, `verifyUnits.ts`, `verifyUnits.test.ts` (criar)
  - **Testes:** V-04f, V-04g, V-04h, V-04i, V-04j, V-04k, V-04l
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/verifyUnits.test.ts` passa
- [x] **01.4 — Poda dos blocos em cascata**
  - **Arquivos:** `pruneBlocks.ts`, `pruneBlocks.test.ts` (criar)
  - **Testes:** V-04m, V-04n, V-04o
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/pruneBlocks.test.ts` passa
- [x] **01.5 — Cobertura por seção, elementos não encontrados e resultado final**
  - **Arquivos:** `sourceSections.ts`, `verifyExperience.ts`, `verifyExperience.test.ts` (criar)
  - **Testes:** V-04p, V-04q, V-04r, V-04s
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos curtos são relativos a `packages/api/src/application/comprehension`. Skill: `layered-backend`. Nada nesta pasta pode citar skill, rule, instrução ou pasta local (DEC-01).

- **Hash:** SHA-256 da lista de pares (caminho, texto) ordenada pelo caminho, serializada em JSON. O caminho já chega relativo ao arquivo principal.
- **Schema de saída:** a CLI do Codex recebe este schema em `--output-schema`, com as regras do Structured Outputs da OpenAI: raiz é um objeto, todo objeto tem `additionalProperties: false`, todo campo é obrigatório (opcional vira `| null`) e há até 10 níveis de aninhamento. Por isso os dois cenários da comparação viajam como lista de tamanho 2, e não como tupla (`prefixItems`), e `parseExperienceContent` devolve a tupla tipada. `experienceJsonSchema()` segue `planningJsonSchema()`.
- **Busca literal:** normalize só espaços e quebras de linha, guardando o mapa de volta às posições do texto original. Diferença de maiúsculas ou de pontuação não casa.
- **Conta dos 20%:** denominador são as unidades `explicit`, `interpretation` e `inference`. Falha quando `descartadas / exigidas > 0,2`.
- **Poda:** some o nó, a regra ou o cenário cujos `unitIds` sumiram todos; se sobrar um, o elemento fica com os que restaram. Aresta que toca nó removido some. O bloco some quando fica sem conteúdo ou com estrutura quebrada: fluxo sem nós, simulação sem regras ou sem `fallback`, comparação sem os dois cenários, regra que cita condição inexistente.
- **Seções:** títulos de nível 1 a 3 e o cabeçalho do arquivo, com os tokens do `marked`, para que `#` dentro de bloco de código não conte. Uma seção está coberta quando alguma evidência válida cai dentro dela.

### Arquivos relevantes
- `packages/api/src/infra/planning/planningOutputSchema.ts`: padrão de schema Zod, `toJSONSchema` e leitura com `safeParse`.
- `packages/api/src/infra/agents/claudeArguments.ts` (`withoutSchemaMeta`): remove `$schema` antes de enviar.

### Arquivos afetados
- `packages/api/src/index.ts`: só exportações de tipo.

### Decisões relacionadas
- DEC-01, DEC-02 e DEC-03 (§17).

## Premissas
- **`blocked` em `SourceBundle`:** a spec pede que um arquivo vazio, que não é texto ou acima do limite apareça sem Gerar (B-02, §7.1), mas o contrato da §15 não tem onde dizer isso.
- **Posições no relatório:** `report.locations` guarda onde cada trecho foi achado, para a tela destacar sem repetir a busca. `Unit.evidence` continua como na spec.
- **Seção sem texto próprio** (um título seguido direto de outro título) não entra em "Não coberto".
- **Evidência de exemplo hipotético ou de "não definido"** é ignorada: essas naturezas não exigem evidência.
- **Tudo podado:** se não sobrar unidade ou bloco, o resultado é `empty` e a geração falha com `invalid_output` (task 06).

## Testes atribuídos
- [ ] V-04a: registro com um tipo e um perfil → devolve os dois pelo id; tipo ou perfil desconhecido lança `source_unknown` · função pública
- [ ] V-04b: os mesmos arquivos em ordem diferente → mesmo hash; um caractere diferente ou outro caminho → hash diferente · função pública
- [ ] V-04c: conteúdo com 61 unidades, 13 blocos, 21 nós, 6 condições, 13 regras ou trecho de 601 caracteres → recusado; 3 ilustrações são aceitas pelo schema e podadas para 2; nos demais limites da §15 → aceito · schema real e poda
- [ ] V-04d: schema JSON gerado → raiz é objeto; nenhum `oneOf`, `allOf` ou `prefixItems`; todo objeto lista todas as propriedades em `required` e tem `additionalProperties: false` · schema real
- [ ] V-04e: id de unidade repetido, `unitIds` que aponta para unidade inexistente ou chave de ilustração repetida → recusado · schema real
- [ ] V-04f: 20 afirmações que exigem evidência, 2 com trecho inexistente → 18 ficam e `discardedUnits` é 2 · conferência sem dublê
- [ ] V-04g: 20 afirmações, 4 com trecho inexistente (exatamente 20%) → aceita · conferência sem dublê
- [ ] V-04h: 20 afirmações, 5 com trecho inexistente → `low_fidelity` com 20 e 5 · conferência sem dublê
- [ ] V-04i: trecho com quebra de linha e espaços diferentes do arquivo → aceito; trecho com uma palavra trocada ou maiúscula diferente → descartado · conferência sem dublê
- [ ] V-04j: trecho que aparece 2 vezes → a posição registrada é a da primeira · conferência sem dublê
- [ ] V-04k: `hypothetical` e `undefined` sem evidência → ficam e não entram na conta dos 20% · conferência sem dublê
- [ ] V-04l: `inference` sem nenhuma evidência, e afirmação com um trecho certo e outro inexistente → as duas são descartadas · conferência sem dublê
- [ ] V-04m: fluxo em que um nó perde todas as unidades e outro perde uma de duas → o primeiro some com as arestas que o tocam; o segundo fica · função pública
- [ ] V-04n: comparação que perde um cenário, simulação que perde o `fallback` e texto sem unidade → os três blocos somem · função pública
- [ ] V-04o: simulação em que uma regra perde as unidades → a regra some e as outras mantêm a ordem · função pública
- [ ] V-04p: arquivo com 4 seções e evidência em 3 → a quarta aparece em `uncovered`, com caminho e título · conferência sem dublê
- [ ] V-04q: linha `# comando` dentro de bloco de código → não vira seção · conferência sem dublê
- [ ] V-04r: perfil com `exceções` e nenhuma unidade com esse papel → `missingRoles` traz `exceções`; o papel cuja única unidade foi descartada também entra · conferência sem dublê
- [ ] V-04s: todas as unidades são hipotéticas e nenhum bloco sobra → `empty` · conferência sem dublê

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `grep -riE "skill|checkout|CLAUDE" packages/api/src/application/comprehension` não encontra nada.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 01.2 · schema Zod, parser e exportações de tipo; comando indicado passou (2 testes).
- 2026-12-24 · 01.3 · localização literal e limiar de fidelidade; comando indicado passou (3 testes).
- 2026-12-24 · 01.4 · poda de blocos e referências; comando indicado passou (3 testes).
- 2026-12-24 · 01.5 · cobertura, roles e resultado final; `pnpm --dir packages/api exec vitest run src/application/comprehension` passou (6 arquivos/12 testes) e `pnpm --dir packages/api typecheck` passou.
- Verificação de isolamento: busca por `skill|checkout|CLAUDE` em `packages/api/src/application/comprehension` sem resultados.

- 2026-12-24 · 01.1 · contratos de fonte/perfil/registro e hash canônico; `pnpm --dir packages/api exec vitest run src/application/comprehension/comprehensionRegistry.test.ts src/application/comprehension/sourceHash.test.ts` passou (2 testes).
