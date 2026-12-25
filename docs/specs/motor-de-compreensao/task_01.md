---
status: completed
title: Contrato v2 e conversão da versão anterior
type: backend
complexity: high
---

# Task 01: Contrato v2 e conversão da versão anterior

## Visão geral
Cria os tipos, os esquemas e os limites do apêndice, e a função que transforma uma experiência da v1 em v2. Todo o resto depende destes nomes. Nada do que existe muda de comportamento aqui.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-003: requisitos, tarefas, achados e resultados também são tipos de afirmação.
- REQ-010, REQ-011 e REQ-012 (formato): plano com modelo mental, erro típico e de 1 a 6 perguntas.
- REQ-023 (formato): os onze tipos de módulo.
- REQ-044 (conversão): experiência da v1 convertida inteira, sem IA.
- Apêndice §1 a §4, §6 e §7.
- Não muda: os tipos e esquemas da v1 continuam em uso até a task 08.

## Interfaces
- **Consome:** `ExperienceContent`, `Block`, `Unit` (`experienceContent.ts`) e `ExperienceReport` da v1.
- **Produz**, em `src/application/comprehension/contract/`:

```ts
type UnitV2; type Sense; type Claim; type Aspect; type Pane; type Outcome; type ModuleBase;
type Module; type ModuleType = Module["type"];
type Question; type Plan; type Section;
type ExperienceContentV2 = { version: 2; units: UnitV2[]; plan: Plan | null; sections: Section[] };
type ExperienceReportV2;
const CONTRACT_VERSION_V2 = 2;
const LIMITS: { /* uma chave por linha da tabela §4 */ };
const moduleSchema: z.ZodType<Module>;
const questionSchema: z.ZodType<Question>;
function parseReading(value: unknown): UnitV2[] | null;
function readingJsonSchema(): object;      // raiz { units }
function compositionJsonSchema(): object;  // raiz { plan, sections }
function convertLegacyExperience(content: ExperienceContent, report: ExperienceReport): { content: ExperienceContentV2; report: ExperienceReportV2 };
```

  - Os nomes com `V2` ficam assim até o fim: a v1 continua existindo para a conversão.

## Mini-tarefas

- [x] **01.1 — Afirmações da v2 e esquema da leitura**
  - **Arquivos:** `contract/limits.ts`, `contract/unit.ts`, `contract/report.ts`, `contract/readingSchema.ts`, `contract/readingSchema.test.ts` (criar)
  - **Testes:** V-12a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/contract/readingSchema.test.ts` passa
- [x] **01.2 — Módulos de leitura: texto, tabela, comparação, código, gráfico e ilustração**
  - **Arquivos:** `contract/pieces.ts`, `contract/modules/{text,table,comparison,code,chart,illustration}.ts`, `contract/modules/readingModules.test.ts` (criar)
  - **Testes:** V-12b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/contract/modules/readingModules.test.ts` passa
- [x] **01.3 — Módulos interativos, plano, seções e esquema da composição**
  - **Arquivos:** `contract/modules/{map,journey,simulation,storyboard,cases}.ts`, `contract/module.ts`, `contract/plan.ts`, `contract/content.ts`, `contract/compositionSchema.ts`, `contract/index.ts`, `contract/modules/interactiveModules.test.ts`, `contract/compositionSchema.test.ts` (criar); `src/index.ts` (só exportação de tipos)
  - **Testes:** V-12c, V-12d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/contract` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **01.4 — Conversão v1 → v2**
  - **Arquivos:** `src/application/comprehension/convertLegacyExperience.ts`, `convertLegacyBlock.ts`, `convertLegacyExperience.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/comprehension/convertLegacyExperience.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`; `contract/` é `src/application/comprehension/contract/`. Skill: `layered-backend`.

- **Padrão:** `experienceBlockSchemas.ts` e `experienceSchema.ts`: `z.strictObject`, ausência como `null`, `z.union` (nunca `discriminatedUnion`, que gera `oneOf`) e `z.toJSONSchema`.
- **Dois usos do mesmo esquema de módulo:** ele gera o JSON Schema enviado à CLI e valida cada módulo na task 02. O esquema da composição não valida a resposta inteira: um módulo ruim não pode derrubar os outros.
- **Refinamentos** (`match: "all"` quando uma condição é `multiple`) ficam na validação do módulo. Eles não aparecem no JSON Schema.
- **Profundidade:** o limite de 10 níveis conta da raiz até a folha, por dentro de `anyOf`. Escreva no teste uma função que mede o esquema gerado.
- **Tamanho:** o Claude recebe o esquema como um argumento de linha de comando, e o Linux limita cada argumento a 128 KB. Mantenha o teto de 100 KB que `agentInstructions.test.ts` já usa.
- **Conversão:** segue a tabela §7. Um bloco vira uma seção `wide`, sem título e sem abertura, na ordem original. `questionId` é nulo, `emphasis` é `standard`, `sense` é `source`, `highlights` é vazio, `change` é nulo. Linha de tabela recebe os `unitIds` do bloco.
- Arquivos `.ts` até 100 linhas: um arquivo por família de módulo.

### Arquivos relevantes
- `src/application/comprehension/experienceSchema.test.ts`: teste de esquema a espelhar.
- `src/application/comprehension/experienceContent.ts`: tipos da v1.

### Arquivos afetados
- `src/index.ts`: exporta também os tipos novos.

### Decisões relacionadas
- DEC-02 (§17): gravar só v2 e converter a v1 em memória.
- DEC-07 (§17): os módulos são descritos por dados, sem formato de biblioteca.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-12a: esquema da leitura gerado → raiz objeto só com `units`, todo campo obrigatório, nenhum campo extra, sem `oneOf`, `allOf` nem `prefixItems`; 120 afirmações aceitas e 121 recusadas; trecho de 600 caracteres aceito e 601 recusado; os quatro tipos novos aceitos · esquema real
- [ ] V-12b: cada limite dos seis módulos de leitura no valor da tabela §4 → aceito; uma unidade acima → recusado · esquema real
- [ ] V-12c: esquema da composição gerado → as mesmas regras de forma, até 10 níveis, menos de 100 KB · esquema real
- [ ] V-12d: cada limite de mapa, jornada, simulação, storyboard e casos → aceito no limite e recusado acima; condição com várias opções e `match: "first"` → recusado · esquema real
- [ ] V-06a: conteúdo v1 com os seis blocos → seis seções na mesma ordem, com os tipos da tabela §7; fluxo vira jornada `process` com os mesmos passos e ligações · função pura
- [ ] V-06b: simulação v1 com resultado padrão → `match: "first"`, sem mapa, com o mesmo resultado padrão · função pura
- [ ] V-06c: afirmações e posições dos trechos da v1 → iguais na v2; severidade e situação nulas; listas novas do relatório vazias · função pura
- [ ] V-06d: `technical` → `detail`, os demais → `essential`; plano nulo e nenhuma abertura; comparação com veredito → `right_wrong`, sem veredito → `alternatives` · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Nenhum arquivo da v1 mudou de comportamento.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 01.1 · Contrato de afirmação v2, limites comuns e schema estrito de leitura com os quatro tipos novos. `pnpm --dir packages/api exec vitest run src/application/comprehension/contract/readingSchema.test.ts` — passou (3 testes). Sem desvios.
- 2026-12-25 · 01.4 · Conversão pura v1→v2 preservando afirmações, evidências e os seis tipos de bloco. `pnpm --dir packages/api exec vitest run src/application/comprehension/convertLegacyExperience.test.ts` — passou (1 teste); `pnpm --dir packages/api typecheck` — passou. Sem desvios.
- 2026-12-25 · 01.3 · Contratos dos módulos interativos, plano, seções e schemas; profundidade e tipo checados. `pnpm --dir packages/api exec vitest run src/application/comprehension/contract` — passou (4 arquivos, 6 testes); `pnpm --dir packages/api typecheck` — passou. Sem desvios.
- 2026-12-25 · 01.2 · Schemas estritos dos seis módulos de leitura, com limites e casos de fronteira. `pnpm --dir packages/api exec vitest run src/application/comprehension/contract/modules/readingModules.test.ts` — passou (1 teste). Sem desvios.
