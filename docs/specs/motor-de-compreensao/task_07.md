---
status: completed
title: Banco, abertura na v2 e tela do Skill Human
type: backend
complexity: high
---

# Task 07: Banco, abertura na v2 e tela do Skill Human

## Visão geral
Aplica a migration 0077 e passa o Skill Human para a tela nova. A partir daqui toda experiência é entregue na v2, inclusive as antigas, convertidas ao abrir. A tela já sabe mostrar as duas etapas e a leitura parcial, que o worker passa a produzir na task 08.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14 e §20: migration aditiva com rollback; linhas v1 intactas.
- REQ-040 (tela): "Lendo a fonte" e "Montando a explicação".
- US-04, REQ-041 e REQ-042 (tela) e regra 7.5: leitura parcial ou experiência mantida, com o motivo e Tentar de novo.
- REQ-044 e B-09: versão anterior legível, sem IA, com aviso; versão mais nova com aviso e a fonte legível.
- NFR-03: largura útil de pelo menos 1.100 px em 1440×900.
- Não muda (§9): "A fonte mudou", acesso por conteúdo, relações, lista, rotas e Cancelar.

## Interfaces
- **Consome:** `convertLegacyExperience` (01); `literalPanes` (02); `ExperienceSections` (05 e 06).
- **Produz:**

```ts
type RequestStage = "reading" | "composing";
type ExperienceOrigin = "composed" | "partial" | "legacy";
type ExperienceView = /* atual */ & { content: ExperienceContentV2 | null; report: ExperienceReportV2 | null; origin: ExperienceOrigin | null; literalPanes: string[] };
type RequestView = /* atual */ & { stage: RequestStage | null };
function readableExperience(stored: Pick<StoredExperience, "contractVersion" | "content" | "report">): { content: ExperienceContentV2; report: ExperienceReportV2; origin: ExperienceOrigin } | null;
```

  - `StoredExperience.content` aceita v1 ou v2. Quem precisa do conteúdo chama `readableExperience`, nunca lê a coluna direto.
  - `ExperienceNotice` (web): aviso de versão anterior ou de leitura parcial, reaproveitado na task 09.

## Mini-tarefas

- [x] **07.1 — Migration 0077 e rollback**
  - **Arquivos:** `packages/api/drizzle/0077_comprehension_stages.sql`, `0077_comprehension_stages_rollback.sql` (criar), `drizzle/meta/_journal.json`, `drizzle/MIGRATION.md`, `src/infra/database/schema/comprehension.ts`, `test/databaseMigrations.ts`, `test/comprehension-stages-migration.test.ts` (criar)
  - **Testes:** V-12e, V-12f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-stages-migration.test.ts test/comprehension-migration.test.ts` passa
- [x] **07.2 — Abrir sempre na v2, com a tela nova**
  - **Arquivos:** API: `src/application/comprehension/readableExperience.ts` (criar), `comprehensionViews.ts`, `application/database/dao/comprehensionDao.ts`, `services/comprehension/{comprehensionExperienceView,comprehensionRequestView,comprehensionRequests}.ts`, `controllers/comprehensionIllustrationWorker.ts`, `test/comprehension-legacy-view.test.ts` (criar). Web: `components/ExperiencePanel.tsx`, `comprehensionModel.ts`, `src/test/comprehensionView.ts`; remover os componentes de bloco da v1, `flowLayout` e `simulationModel` só se a task 06 não os usa, e os testes deles
  - **Testes:** V-06e, V-06f, V-06g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-legacy-view.test.ts test/comprehension-view.test.ts test/comprehension-requests.test.ts test/comprehension-router.test.ts test/comprehension-illustration-worker.test.ts` e `pnpm --dir apps/web exec vitest run src/features/comprehension` passam; `typecheck` dos dois pacotes sem erros
- [x] **07.3 — Etapas, motivos, leitura parcial e versões**
  - **Arquivos:** `apps/web/src/features/comprehension/components/{RequestNotice,ComprehensionActions,ComprehensionPanel}.tsx`, `components/ExperienceNotice.tsx` (criar), `comprehensionCopy.ts`, `components/ComprehensionStages.test.tsx` (criar)
  - **Testes:** V-09h, V-09i, V-09j, V-06h
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension` passa
- [x] **07.4 — Tela ampla e estado da leitura parcial na lista**
  - **Arquivos:** `apps/web/src/features/skill-human/components/SkillHumanItem.tsx` e o teste; `packages/api/src/application/comprehension/comprehensionItemState.ts`, `services/comprehension/comprehensionView.ts`, `infra/database/dao/comprehension/comprehensionStates.ts`, `test/skill-human-list.test.ts`
  - **Testes:** V-09k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-list.test.ts` e `pnpm --dir apps/web exec vitest run src/features/skill-human` passam; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Skills: `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`.

- **Migration:** `stage` (texto nulo, só `reading` ou `composing`), `knowledge` (jsonb nulo) e `identity` (texto nulo, 64 caracteres). No journal, `idx` 74 e um `when` maior que `1795800000017`: valor repetido já fez migration ser pulada. Registre-a também em `FEATURE_MIGRATIONS`.
- **07.2 muda os dois pacotes de uma vez:** o tipo de `view` vem do router, e separar deixaria o typecheck do web quebrado.
- **Origem:** `contract_version` 1 → `legacy`; 2 com plano nulo → `partial`; 2 com plano → `composed`; outra → ilegível. A linha do banco não é reescrita ao abrir.
- **Ilustração da v1:** "Gerar outra" e pedidos na fila continuam funcionando. O worker de imagem e `illustrationKeys` acham o módulo no conteúdo convertido.
- **Até a task 08, o worker grava v1:** uma geração nova aparece como "Gerada na versão anterior". É esperado.
- **Textos:** "Lendo a fonte", "Montando a explicação", "Gerada na versão anterior". A falha diz a etapa antes do motivo: "Na leitura da fonte:" ou "Ao montar a explicação:".
- **Botão:** `failed` → Tentar de novo; `legacy`, `partial` sem falha e versão mais nova → Gerar de novo.
- **Largura:** a página do item passa de `max-w-3xl` para até 1.440 px. Com a barra lateral de 240 px, sobram 1.200 px em 1440×900: o espaço lateral não pode passar de 50 px de cada lado. Cabeçalho, relações e fonte ficam em coluna de leitura. A lista não muda.
- **Leitura parcial:** `ExperienceSections` já mostra as afirmações em "Tudo o que a fonte diz". Nesse caso ela vem aberta, sem a frase das que ficaram de fora.

### Arquivos relevantes
- `packages/api/test/comprehension-service-support.ts`: mundo de teste, com `completeQueuedText` e `seedImage`.
- `apps/web/src/features/comprehension/components/ComprehensionPanel.test.tsx`: comportamento atual a preservar.

### Arquivos afetados
- `apps/web/src/test/{comprehension,comprehensionView}.ts`: a primeira some se ninguém mais a usa.

### Decisões relacionadas
- DEC-02 (§17).

## Premissas
- **`literalPanes` é um acréscimo à §15:** a origem do código é calculada ao abrir e vai junto na `view`. Assim vale também para a v1, sem gravar nada.
- **Leitura parcial na lista** aparece como "Falhou", ou "Em geração" durante a nova tentativa. "Pronta" enganaria, e hoje um item nessa situação já aparece como "Falhou".
- **Texto para versão mais nova:** "Gerada em uma versão mais nova do Flow Dev".

## Testes atribuídos
- [x] V-12e: aplicar a 0077 com experiências, pedidos e imagens da v1 → linhas iguais, colunas novas nulas; etapa fora das duas → recusada · migration em Postgres
- [x] V-12f: rollback com uma experiência v2 e uma leitura parcial → as três colunas somem e as experiências ficam; aplicar de novo funciona · migration em Postgres
- [x] V-06e: experiência v1 com os seis blocos, aberta pela API → conteúdo v2 inteiro, origem versão anterior, mesmas evidências; a linha no banco continua igual e nenhum pedido é criado · tRPC + Postgres
- [x] V-06f: experiência na versão 3 → sem conteúdo e com a fonte; Gerar de novo cria um pedido · tRPC + Postgres
- [x] V-06g: ilustração da v1 com imagem → aparece com a imagem; "Gerar outra" desenha a partir da mesma cena · serviço + worker de imagem + Postgres; CLI falsa
- [x] V-06h: origem versão anterior → "Gerada na versão anterior" e Gerar de novo, com a experiência legível; versão mais nova → aviso, Gerar de novo e a fonte · telas com RTL, API simulada
- [x] V-09h: pedido em leitura e depois em composição → "Lendo a fonte" e depois "Montando a explicação", sem recarregar; na fila → "Na fila" e Cancelar · telas com RTL, API simulada
- [x] V-09i: composição falhou e há leitura parcial → afirmações legíveis, "Ao montar a explicação:" com o motivo e Tentar de novo; nenhum módulo · telas com RTL, API simulada
- [x] V-09j: composição ou leitura falhou com experiência pronta → a experiência continua, com a etapa, o motivo e Tentar de novo · telas com RTL, API simulada
- [x] V-09k: leitura parcial gravada → a lista mostra "Falhou"; com pedido ativo → "Em geração"; experiência v1 → "Pronta" · serviço + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Nenhum componente de bloco da v1 sobrou no web.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 07.1 · Migration 0077 (stage, knowledge, identity) com rollback, journal `idx` 74 e `when` 1795800000018, registrada em `FEATURE_MIGRATIONS`. `vitest run --config vitest.integration.config.ts test/comprehension-stages-migration.test.ts test/comprehension-migration.test.ts` — passou (5 testes). `db:migrate` não foi rodado.

- 2026-12-25 · 07.2 · `readableExperience` converte a v1 ao abrir; view, refazer imagem e worker de imagem leem por ela; a tela usa `ExperienceSections`; componentes de bloco da v1, `simulationModel` e `src/test/comprehension.ts` removidos. Integração (legacy-view, view, requests, router, illustration-worker) — 21 testes; `vitest run src/features/comprehension src/features/skill-human` — 21 arquivos, 88 testes; typecheck dos dois pacotes e lint do web — passaram. Desvios: os testes V-11g–i e V-11j–l (spec base) foram portados para `ComprehensionEvidence.test.tsx` e `ComprehensionReport.test.tsx` em vez de apagados; `flowLayout` fica porque a jornada o usa.

- 2026-12-25 · 07.3 · etapas "Lendo a fonte"/"Montando a explicação", falha com a etapa na frente, `ExperienceNotice` (versão anterior e leitura parcial) e versão mais nova. `vitest run src/features/comprehension` — 20 arquivos, 86 testes, passou. O teste V-11e da spec base passou a esperar o texto da versão mais nova.

- 2026-12-25 · 07.4 · página do item até 1.440 px, com cabeçalho, relações, referências não lidas e fonte em coluna de leitura; leitura parcial conta como não pronta na lista (SQL) e na view (`comprehensionItemState`). `comprehensionView.ts` não precisou mudar: a view já carrega `origin`. Integração (skill-human-list, view) — 10 testes; `vitest run src/features/skill-human src/features/comprehension` — 22 arquivos, 94 testes; typecheck dos dois pacotes — ok; lint — 0 erros, 1 aviso anterior. Largura conferida no navegador no e2e do fim do trabalho.
- 2026-12-25 · e2e do fim do trabalho · `pnpm --dir apps/web e2e:prepare` (com a 0077) e `test:e2e e2e/skill-human.spec.ts`, ajustado para a tela nova (ícone "Evidências de …" e largura em 1440×900). 1ª execução: falhou no V-13a porque o título do item não apareceu em 5 s; 2ª, sozinho e sem mudança: 1 passou, 0 pulados. Registrado como instável.
