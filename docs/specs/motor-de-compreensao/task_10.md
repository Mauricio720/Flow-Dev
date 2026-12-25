---
status: completed
title: Documentação, relatório e jornadas ponta a ponta
type: test
complexity: medium
---

# Task 10: Documentação, relatório e jornadas ponta a ponta

## Visão geral
Atualiza os documentos do produto, escreve o relatório da entrega e as jornadas no navegador, e roda, uma única vez, os e2e da feature. É a última tarefa: a suíte completa fica para a etapa de Regressão.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- US-01, US-02, US-03 e US-06 de ponta a ponta, em uma jornada.
- US-05 (1 e 2): exemplos de revisão e de QA no navegador.
- NFR-03, NFR-04, NFR-06, B-07 e B-08 no navegador real.
- §24: relatório, `PRODUCT.md`, `DESIGN.md`, `MIGRATION.md`, histórico da spec base e spec corrigida no que mudou.

## Interfaces
- **Consome:** `createComprehensionWorkerPool` e CLI falsa por etapa (04 e 08); tela do Skill Human (07); páginas de exemplos (09).
- **Produz:** `docs/specs/motor-de-compreensao/relatorio.md` e a pasta `capturas/`.

## Mini-tarefas

- [x] **10.1 — Produto, design, migration e specs**
  - **Arquivos:** `apps/web/PRODUCT.md`, `apps/web/DESIGN.md`, `packages/api/drizzle/MIGRATION.md`, `docs/specs/skill-human/spec.md`, `docs/specs/motor-de-compreensao/spec.md`
  - **Testes:** nenhum; é texto
  - **Pronto quando:** `grep -n "Montando a explicação\|sense-\|0077" apps/web/PRODUCT.md apps/web/DESIGN.md packages/api/drizzle/MIGRATION.md` mostra as duas etapas, as cores e a migration; o histórico da spec base lista os requisitos substituídos (§9) e o desta spec, as premissas aceitas de `_tasks.md`
- [x] **10.2 — Jornadas escritas**
  - **Arquivos:** `apps/web/e2e/skill-human.spec.ts`, `apps/web/e2e/fixtures/skillHumanScripts.ts`, `apps/web/e2e/comprehension-examples.spec.ts` (criar), `apps/web/e2e/warmUpServer.ts`
  - **Testes:** escreve V-13a, V-14a, V-14b, V-14c, V-14d, V-14e; a execução é a 10.4
  - **Pronto quando:** `pnpm --dir apps/web exec playwright test --list skill-human.spec.ts comprehension-examples.spec.ts` lista as jornadas; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
- [x] **10.3 — Relatório da entrega**
  - **Arquivos:** `docs/specs/motor-de-compreensao/relatorio.md` (criar)
  - **Testes:** nenhum; é texto
  - **Pronto quando:** o arquivo tem todas as partes da §24, com os comandos já registrados nas tarefas 01 a 09; só os resultados dos e2e e as capturas ficam marcados "pendente da 10.4"
- [x] **10.4 — Rodada única dos e2e da feature**
  - **Arquivos:** só os que uma falha exigir; depois, `relatorio.md` e `docs/specs/motor-de-compreensao/capturas/`
  - **Testes:** V-13a, V-14a, V-14b, V-14c, V-14d, V-14e
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e, depois, `pnpm --dir apps/web test:e2e skill-human.spec.ts comprehension-examples.spec.ts` passam, sem spec pulado; o relatório tem os resultados e as capturas, sem nenhum "pendente"
  - **Nota:** rode sem outros testes, typecheck ou lint ao mesmo tempo. Se um falhar, repita só ele, uma vez e sozinho; se passar, registre como instável. Se falhar de novo, leia o `error-context.md` e a captura antes de mudar algo e, depois de corrigir, repita só ele. Se nada na mudança explicar a falha, registre-a com a evidência para a operadora decidir.

## Detalhes de implementação
Skill: `e2e-environment`; rule `.agents/rules/e2e-testing.md`.

- **Por que estes dois arquivos:** `skill-human.spec.ts` é o único e2e do fluxo que muda, e o outro é novo. Nenhum outro e2e abre estas telas.
- **Jornada do Skill Human:** o roteiro atual da CLI falsa é da v1. Troque por leitura e composição, com um mapa e uma simulação ligada a ele. Para ver as duas etapas sem depender da sorte, o roteiro atrasa cada resposta por um tempo maior que a consulta da tela, que é de 3 s; a CLI falsa ganha `delayMs` se ainda não tiver.
- **Exemplos no navegador:** a página lê os arquivos versionados; não precisa de worker nem de projeto, só de `seed.user()` e `signInAs`. O banco e2e é o descartável.
- **Largura e rolagem:** compare `scrollWidth` com `clientWidth` do documento e meça a região da explicação em 1440×900.
- **Movimento reduzido:** `page.emulateMedia({ reducedMotion: "reduce" })` e a duração da transição do nó selecionado.
- **Capturas:** gravadas em `testInfo.outputPath`. Depois da rodada, copie para `capturas/` só as do relatório: os testes não escrevem em `docs/`.
- **Rotas frias:** acrescente `/dev/comprehension` e um exemplo ao `warmUpServer.ts`.
- **Relatório:** verificações e resultados, cobertura real × prevista por tipo, disponibilidade de imagem, migração, decisões e limitações. Para instrução, rule, spec e revisão, compare Markdown, experiência anterior quando houver e nova: propósito, duas condições, uma consequência, onde está a evidência e atritos. Sem percentual de ganho.
- **Produto:** `PRODUCT.md` descreve só o que tem entrada, e diz que spec, tarefa, revisão e QA existem como exemplos de desenvolvimento.

### Arquivos relevantes
- `apps/web/e2e/fixtures/comprehensionWorker.ts`: serviço de agentes de teste.
- `docs/specs/skill-human/task_09.md`: como a rodada anterior foi montada.

### Arquivos afetados
- `packages/api/test/fixtures/agents/fakeCli.mjs`, só para o atraso.

### Decisões relacionadas
- DEC-05 e DEC-06 (§17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-13a: membro abre uma skill, clica em Gerar, vê "Lendo a fonte" e "Montando a explicação" sem recarregar, muda uma condição e vê o mapa e o resultado mudarem, abre a evidência com o trecho destacado e vê a ilustração com a legenda · interface + API + worker + Postgres; CLI falsa
- [x] V-14a: exemplos de instrução, rule, spec e revisão em 1440×900, 1366×768 e 390×844 → a página não rola na horizontal; em 1440×900 a explicação tem pelo menos 1.100 px; em 390×844 os mapas viram lista · navegador + exemplos versionados
- [x] V-14b: os quatro nos temas claro e escuro → título, controles e texto visíveis, com captura de cada um · navegador + exemplos versionados
- [x] V-14c: exemplo de instrução só com o teclado → muda uma condição, seleciona um nó, abre e fecha a evidência, com o foco visível em cada passo · navegador + exemplos versionados
- [x] V-14d: exemplo de revisão → filtra por uma severidade da fonte e compara esperado e observado; exemplo de QA → distingue o que passou, falhou, não foi executado e não foi informado, conforme o documento · navegador + exemplos versionados
- [x] V-14e: movimento reduzido → selecionar um nó muda o destaque sem transição; sem a preferência, a transição dura até 200 ms · navegador + exemplos versionados

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Os dois arquivos de e2e passaram na mesma rodada, ou cada falha está classificada no registro com a evidência.
- Nenhuma suíte completa foi rodada: isso é da etapa de Regressão.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 10.1 · `PRODUCT.md` e `DESIGN.md` descrevem as duas etapas, as onze representações e as evidências; histórico das duas specs atualizado; a seção 0077 do `MIGRATION.md` já veio da 07. `grep -n "Montando a explicação\|sense-\|0077" apps/web/PRODUCT.md apps/web/DESIGN.md packages/api/drizzle/MIGRATION.md` mostra os três. Sem desvios.
- 2026-12-25 · 10.2 · Jornadas escritas: V-13a em `skill-human.spec.ts`, com leitura e composição atrasadas em 4 s; V-14a a V-14e nas páginas de exemplo. `pnpm --dir apps/web exec playwright test --list skill-human.spec.ts comprehension-examples.spec.ts comprehension-controls.spec.ts` → 13 testes em 3 arquivos · `typecheck` e `lint` do web sem erros · `vitest … test/comprehension-two-stages.test.ts test/comprehension-stages.test.ts` → 11/11 (usam a CLI falsa).
  - Desvios: V-14c a V-14e ficaram em `comprehension-controls.spec.ts`, e os dados e ajudas em `fixtures/{skillHumanComposition,comprehensionExamples}.ts`, pelo limite de 100 linhas; `fakeCli.mjs` ganhou `delayMs`.
- 2026-12-25 · 10.3 · `relatorio.md` com as partes da §24; só os e2e e as capturas estão como "pendente da 10.4". Antes dos e2e: web da feature 104/104, unitários 97/97, integração 116/116, `typecheck` dos dois pacotes e lint do web sem erros.
  - Desvios: correção do perfil de revisão (registro da 09) e, no V-14c, a abertura de um módulo de aprofundamento pelo teclado, que a 05.2 deixou para o e2e.
- 2026-12-25 · 10.4 · `pnpm --dir apps/web e2e:prepare` e os três arquivos num comando: 5 passaram, 8 falharam. Os 8 repetidos com `--last-failed --workers=1`: V-13a passou (instável); 7 falharam de novo. Depois das correções, `test:e2e comprehension-examples.spec.ts comprehension-controls.spec.ts` → 12/12, nenhum pulado. Capturas copiadas para `capturas/` e relatório sem pendências.
  - Correções: seletor do nó no teste (V-14c, V-14e); `relative` nos contêineres que rolam de `TableModule.tsx` e `CodeLines.tsx`; botões de `StoryboardNav.tsx` quebram linha (V-14a); título do módulo recolhido na mesma linha do ▶ (`ModuleFrame.tsx`) e linha de código sem quebra (`CodeLines.tsx`), vistos nas capturas; `reading.md` e `composing.md` sobre natureza de linha de tabela e título sem situação, com `qa-execution-review` gerado pela terceira vez (V-14d). Depois delas: web 96/96, exemplos, prompts e instruções 21/21, `typecheck` e lint sem erros.
  - Desvios: um spec temporário mediu o que passava da largura e foi apagado; o diagnóstico não tinha como ser feito sem navegador.
