---
status: completed
title: Exemplos gerados e página de desenvolvimento
type: frontend
complexity: high
---

# Task 09: Exemplos gerados e página de desenvolvimento

## Visão geral
Gera com o motor real os nove exemplos da spec e cria a página que os mostra, só em desenvolvimento. É a prova de que o motor serve a spec, tarefa, revisão e QA, e o momento de ver se as composições ensinam de verdade.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-062: página só em desenvolvimento e só para quem entrou.
- REQ-063: cada exemplo diz documento, commit, agente, modelo, data e se o tipo já tem entrada no produto.
- REQ-060 (prova): os perfis novos passam pelo mesmo motor e pelo mesmo renderer.
- G2 e regra 7.6: nove exemplos, com composições diferentes entre si, e os quatro estados simulados.
- P-03: no máximo três exemplos com imagem. P-04: agente padrão; se sair raso, o relatório registra e recomenda outro.
- §18: 404 em produção; fonte mascarada antes de ir para o repositório.

## Interfaces
- **Consome:** comando `comprehension:example`, catálogo e pasta dos exemplos (04); `verifyReading`, `verifyComposition` (02); `ExperienceSections` (05 e 06); `ExperienceNotice` (07).
- **Produz:**

```ts
// @flow-dev/api/server
function listComprehensionExamples(): Promise<ExampleSummary[]>;
function readComprehensionExample(id: string): Promise<ComprehensionExample | null>;
```

  - Rotas `/dev/comprehension` e `/dev/comprehension/[exampleId]`.

## Mini-tarefas

- [x] **09.1 — Exemplos com entrada no produto**
  - **Arquivos:** `packages/api/resources/comprehension-examples/{instruction-root-agents,skill-flow-pull-request,skill-layered-backend,rule-code-standards,rule-e2e-testing}/` (gerar), `packages/api/src/infra/comprehension/exampleReader.ts`, `packages/api/src/server.ts`, `packages/api/src/infra/comprehension/examples.test.ts` (criar); `reading.md`, `composing.md` e perfis, se preciso
  - **Testes:** V-10g, V-11a
  - **Pronto quando:** o comando terminou com código 0 para os cinco, e `pnpm --dir packages/api exec vitest run src/infra/comprehension/examples.test.ts` passa
  - **Nota:** consome a assinatura, como a P-03 autoriza. Leia cada experiência antes de aceitar. Anote no Registro as repetições e o motivo de cada uma.
- [x] **09.2 — Exemplos de spec, tarefa, revisão e QA**
  - **Arquivos:** `packages/api/resources/comprehension-examples/{spec-session-task-selection,task-token-usage,review-work-machines,qa-execution-review}/` (gerar), `examples.test.ts`
  - **Testes:** V-10h, V-11b
  - **Pronto quando:** o comando terminou com código 0 para os quatro, `examples.test.ts` passa com os nove e há no máximo três exemplos com imagem
- [x] **09.3 — Lista e página do exemplo**
  - **Arquivos:** `apps/web/src/app/dev/comprehension/page.tsx`, `apps/web/src/app/dev/comprehension/[exampleId]/page.tsx`, `apps/web/src/features/comprehension-examples/{index.ts,exampleCopy.ts}`, `components/{ExampleList,ExampleView,ExampleIdentity}.tsx`, `server/loadExamples.ts`, `components/ExampleView.test.tsx`, `server/loadExamples.test.ts` (criar)
  - **Testes:** V-10i, V-10j, V-10k
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension-examples` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
- [x] **09.4 — Estados simulados**
  - **Arquivos:** `apps/web/src/features/comprehension-examples/simulatedStates.ts`, `components/SimulatedStates.tsx`, `simulatedStates.test.tsx` (criar), `ExampleList.tsx`
  - **Testes:** V-10l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension-examples` passa; `pnpm build` sem erros
  - **Nota:** o build entra aqui porque há rotas novas.

## Detalhes de implementação
Skills: `nextjs-folder-structure`, `layered-backend`. Leia `apps/web/AGENTS.md` e, em `node_modules/next/dist/docs/`, o guia de páginas dinâmicas e de `notFound`.

- **Avaliar antes de aceitar:** a pessoa entende propósito, duas condições e uma consequência sem abrir o Markdown? Duas composições parecem o mesmo molde? Se sim para o molde, ajuste `composing.md` ou o `teaching` do perfil e gere de novo. Não edite o JSON gerado à mão: a DEC-06 proíbe.
- **Imagens:** peça `--images` só nos exemplos em que a composição trouxe uma ilustração útil.
- **Revalidação:** o teste passa cada exemplo de novo por `verifyReading` e `verifyComposition` contra a fonte gravada com ele. Exemplo aceito não pode perder nenhum módulo.
- **Acesso:** primeiro `process.env.NODE_ENV === "production"` → `notFound()`; depois a sessão, como em `app/dev/page.tsx`. A ordem importa: em produção, nem o redirecionamento para o login revela a rota.
- **Rotas enxutas:** a página só chama `loadExamples` e o componente.
- **Imagem na página:** o servidor entrega o PNG como `data:`, sem criar outra rota.
- **Identificação:** no topo, "Exemplo de desenvolvimento", documento, commit, agente, modelo, esforço, data e "Este tipo já tem entrada no produto" ou "Este tipo ainda não tem entrada no produto".
- **Estados simulados:** imagem pendente, imagem com erro, leitura parcial e versão anterior, a partir de um exemplo gravado e dos componentes do produto. Todos com a etiqueta "Estado simulado".

### Arquivos relevantes
- `apps/web/src/app/dev/page.tsx`: página de desenvolvimento atual.
- `apps/web/src/lib/auth/session.ts`: sessão no servidor.

### Arquivos afetados
- `packages/api/src/server.ts`: exporta o leitor dos exemplos.

### Decisões relacionadas
- DEC-06 (§17).

## Premissas
- **Composições distintas** se medem pela representação do módulo em destaque e pela sequência de tipos. A qualidade didática não tem prova automática (§22).
- **Consumo:** nove documentos mais repetições. Se um exemplo não sair bom depois de três gerações com o agente padrão, pare, registre e siga a P-04.

## Testes atribuídos
- [x] V-10g: cada exemplo do produto, conferido de novo contra a fonte gravada → aceito, sem perder afirmação nem módulo; nenhuma severidade ou situação · exemplos versionados + conferências reais
- [x] V-10h: os quatro documentos → aceitos do mesmo modo; os nove ids da tabela 7.6 existem, com documento, commit de 40 caracteres, agente, modelo, data e entrada no produto; no máximo três com imagem; nenhum segredo · exemplos versionados
- [x] V-10i: ambiente de produção, com e sem sessão → não encontrado nas duas rotas; id desconhecido → não encontrado · carregador do servidor; ambiente e sessão simulados
- [x] V-10j: desenvolvimento sem sessão → vai para o login; com sessão → os nove exemplos · carregador do servidor; sessão simulada
- [x] V-10k: exemplo de revisão → aviso de exemplo de desenvolvimento, documento, commit, agente, modelo, data e "ainda não tem entrada"; exemplo de rule → "já tem entrada" · telas com RTL
- [x] V-10l: os quatro estados → etiqueta "Estado simulado" e o mesmo aviso que o produto mostra em cada caso · telas com RTL
- [x] V-11a: as duas skills → sequências de tipos de módulo diferentes · exemplos versionados
- [x] V-11b: instrução, rule, spec e revisão → quatro representações em destaque distintas · exemplos versionados

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Os nove exemplos saíram do comando, sem edição manual.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint` e `pnpm build` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 09.1 · Cinco exemplos do produto gerados pelo comando com o agente padrão (Claude Code, sonnet, esforço baixo), todos com saída 0. Criados `exampleReader.ts` e `examples.test.ts`; `server.ts` e `index.ts` exportam o leitor e os tipos. Comandos: `pnpm --dir packages/api comprehension:example -- --id <id>` (0 nos cinco) · `pnpm --dir packages/api exec vitest run src/infra/comprehension/examples.test.ts` → 12/12 · `pnpm --dir packages/api typecheck` sem erros.
  - Repetições: `instruction-root-agents` 2 (a primeira abria no mapa, mas a simulação não estava ligada a ele); `rule-code-standards` 3 (a da 04.5 usava um contrato antigo; a segunda trazia comparações sem aspectos); `skill-layered-backend` 2 (a primeira falhou com `composition_invalid`: `composing.md` não dizia que o módulo precisa responder a uma pergunta da mesma representação); `skill-flow-pull-request` e `rule-e2e-testing` 1.
- 2026-12-25 · 09.2 · Quatro documentos gerados do mesmo modo; os nove somam zero exemplos com imagem (nenhuma composição trouxe ilustração, então `--images` não foi usado). Mesmo comando e mesmo teste da 09.1 → 12/12, com os nove.
  - Repetições: `spec-session-task-selection` e `task-token-usage` 1; `review-work-machines` 2 (M-1 a M-3 saíram sem severidade); `qa-execution-review` 2 (os cenários que falharam saíram como "não informado").
  - Desvios: (1) `reading.md`, `composing.md` e a orientação de abertura dos perfis (`skillHumanProfiles.ts`, `{spec,review,qa,task}Profile.ts`) foram reescritos, como a tarefa permite; (2) correção de defeito da 02: `normalizeState` procurava pedaços de texto e não palavras inteiras, e não reconhecia o plural nem `passed`/`failed`/`not run`; agora usa `containsAnyWord` (`reading/ruleWords.ts`), com casos novos em `normalizeState.test.ts` (5 falhavam antes); (3) `exampleCatalog.ts` passou a apontar para os documentos da §7.6 (`consumo-de-tokens/_tasks.md` e `trabalho-por-maquina/reviews/review-002.md`), e o tipo virou `ExampleEntry`; (4) o comando mostra as recusas quando a geração falha (`comprehensionExample.ts` e `comprehensionPipeline.ts`); (5) o teste de segredos percorre os textos do JSON e ignora o que já está como `[segredo removido]`, porque `maskSecrets` altera de novo o próprio resultado.
- 2026-12-25 · 09.3 · Lista e página do exemplo em `/dev/comprehension`. Em produção, `notFound()` antes da sessão. Comandos: `pnpm --dir apps/web exec vitest run src/features/comprehension-examples` → 10/10 (3 arquivos) · `pnpm --dir apps/web typecheck` sem erros · `pnpm --dir apps/web lint` sem erros (1 aviso antigo em `useConversationScroll.ts`).
  - Desvios: `exampleSections.ts` separa a lista por entrada no produto; `src/test/comprehensionExample.ts` monta o exemplo dos testes; `features/comprehension/index.ts` passou a exportar `ExperienceNotice`, `ExperienceSections`, `SourceFiles`, `IllustrationSlot` e os textos que os estados simulados repetem do produto.
- 2026-12-25 · 09.4 · Quatro estados simulados a partir do exemplo `rule-code-standards`. Comandos: o mesmo `vitest run` → 10/10 · `pnpm build` saída 0; `/dev/comprehension` sai estática (404 em produção) e `/dev/comprehension/[exampleId]`, dinâmica. Os três avisos do Turbopack são de `agentInstructions.ts` e `worktreeProjectCleanup.ts`, em linhas que este trabalho não mudou.
  - Desvio: `loadSimulationBase` em `loadExamples.ts` e a `page.tsx` da lista entregam o exemplo de base aos estados.
- 2026-12-25 · 09.2, ajuste feito na 10.3 · O perfil de revisão tinha um papel "severidade", que nenhuma afirmação podia ocupar (a severidade é um campo, e cada afirmação tem um papel só), e o exemplo dizia que a severidade não foi encontrada. O papel saiu de `reviewProfile.ts`, e `review-work-machines` foi gerado pela terceira vez (saída 0). `vitest run src/infra/comprehension/examples.test.ts src/application/comprehension/profiles` → 13/13.
