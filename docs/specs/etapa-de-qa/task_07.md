---
status: completed
title: "Jornada automatizada de QA e gates da feature"
type: test
complexity: high
---

# Task 07: Jornada automatizada de QA e gates da feature

## Visão geral
Conectar a feature em uma jornada Playwright com backend e worker reais e runtime roteirizado, incluindo PNG real e Mermaid real. Consolidar os gates finais sem depender de contas externas ou testes manuais.

<critical>
- LEIA spec.md, AGENTS.md da raiz e das pastas afetadas e .agents/rules/code-standards.md antes de começar; use as skills obrigatórias da camada.
- Cada mini-tarefa deve permanecer revisável em cerca de 10 minutos (até aproximadamente 200–300 linhas alteradas, testes incluídos). Se uma extração ultrapassar isso, divida e atualize os documentos antes de continuar, sem ampliar o escopo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e conferir seu Pronto quando.
- NÃO saia dos arquivos listados sem registrar motivo no Registro de execução; caminhos marcados como criar são propostas, os demais são referências existentes a conferir.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Asserções devem provar efeito observável específico, com oráculo da spec; nada de toBeTruthy, snapshot amplo ou apenas ausência de exceção. Use Postgres/FS/autorização reais onde indicado e dublês apenas nas fronteiras declaradas. Controle relógio/IDs; em regressão, reproduza antes de corrigir.
- Ao iniciar, mude status para in_progress aqui e no manifesto. Só conclua com todas as mini-tarefas e testes comprovados. Mantenha os registros de comandos/resultados; a revisão spec-conformance ocorre uma vez ao fim da feature.
- Respeite 100 linhas por arquivo .ts/classe, 30 por função, no máximo 3 parâmetros (ou objeto), sem comentários desnecessários, sem mais de 3 if/else encadeados e sem segredos. Divida módulos por responsabilidade.
- Durante implementação, execute somente testes afetados e agrupe typecheck do pacote; ao fim da tarefa execute uma única vez a suíte completa de cada pacote alterado (API: test e test:integration; web: test), repetindo só após falha/correção. Não defina TEST_DATABASE_URL; a integração sobe Postgres descartável. Não aumente timeout nem reduza workers.
- Rode comandos unidos por ponto e vírgula um de cada vez e confira o código de saída de cada um.
- Não execute commit/push/PR nem implementação de itens fora da spec. Para mudanças backend use layered-backend; transporte use trpc-nextjs; frontend use nextjs-folder-structure; E2E use e2e-environment. Esta tarefa não autoriza mudar skills.
</critical>

## Requisitos
- **E2E-ESCOPO**: DEVE provar a jornada crítica V-11 pelo browser com autenticação, app, worker e banco de teste reais; apenas agentes e GitHub são substituídos.
- **DOD-01**: DEVE cumprir §24: suítes API/web, integração real, typecheck, lint, build e E2E afetado.
- **NC-05**: Captura de outras finalidades DEVE continuar restrita a Markdown (§9); a capacidade binária é exclusiva do runtime roteirizado quando o roteiro a pede.

## Interfaces
- Consome: tasks.qa.* e aba pronta; fixtures sessionScript/workSeed/taskSetSeed; ambiente e2e com GitHub falso e worker.
- Produz: scriptedFileStep com escrita binária explícita e compatível com write_file textual; fixtures QA isoladas; e2e/qa-cycle.spec.ts.
- Produz: evidência automatizada de plano desenhado, imagem carregada, Reprovada → Executando → Aprovado na rodada 2 sem recarregar.

## Mini-tarefas

- [x] **07.1 — Adicionar escrita binária ao runtime roteirizado com contrato validado**
  - **Arquivos:** `packages/api/src/infra/terminal/scriptedFileStep.ts`; `packages/api/src/infra/terminal/scriptedFileStep.test.ts`; `packages/api/src/infra/terminal/scriptedSessionSteps.ts (se o schema exigir)`; `apps/web/e2e/fixtures/sessionScript.ts`; `apps/web/e2e/fixtures/qaCycleScripts.ts (criar)`.
  - **Testes:** V-11a.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/terminal/scriptedFileStep.test.ts` passa, com resultado registrado.
  - **Nota:** Não fazer o parser textual existente inferir binário pela extensão. Incluir schema/validação do roteiro no mesmo diff e limitar a capacidade ao runtime de teste.

- [x] **07.2 — Provar o ciclo completo no browser e registrar os gates finais**
  - **Arquivos:** `apps/web/e2e/qa-cycle.spec.ts (criar)`; `apps/web/e2e/fixtures/qaCycleScripts.ts`; `apps/web/e2e/fixtures/qaCycleSeed.ts (criar)`; `apps/web/e2e/fixtures/workSeed.ts (somente extensão necessária)`; `apps/web/e2e/fixtures/taskSetSeed.ts (somente extensão necessária)`; `apps/web/e2e/terminal-execution.spec.ts (expectativa ampliada na 02.5)`.
  - **Testes:** V-11b, V-11c.
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare`. `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts`. `pnpm --dir packages/api test`. `pnpm --dir packages/api test:integration`. `pnpm --dir apps/web test`. `pnpm typecheck`. `pnpm lint`. `pnpm build` passa, com resultado registrado.
  - **Nota:** Usar passos wait_message/sincronização por estados visíveis para observar Reprovada/Executando sem sleeps ou tempos aumentados. Verificar imagem por loaded/naturalWidth e Mermaid por elemento gráfico acessível, não por className. Não usar skip/fixme: preparar o ambiente. Cada spec cria e limpa seus dados.

## Detalhes de implementação
Ler .agents/skills/e2e-environment/SKILL.md e .agents/rules/e2e-testing.md antes de criar ou rodar Playwright. Espelhar plan-run.spec.ts e os seeds existentes, garantindo acesso da operadora ao repositório pelo GitHub falso. Rodar e2e:prepare antes do primeiro Playwright e após migration nova. A jornada deve consumir estado da aplicação; inserções diretas só preparam o estado inicial. Não usar contas reais. Os gates são prova de implementação futura; não serão executados durante este planejamento.

### Arquivos relevantes
- `spec.md`, em especial §7, §13–§16 e §23: contrato e oráculos.
- `_tasks.md`: dependências, ondas, controle e cobertura.
- `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx` e `hooks/useReviewTab.tsx`: referência de fluxo.

### Arquivos afetados
Os arquivos estão enumerados por mini-tarefa acima. Helpers e testes novos devem permanecer na pasta da responsabilidade e respeitar o limite de tamanho; registre cada extração necessária no log.

### Decisões relacionadas
- Sem decisão nova: preservar as decisões da spec.

## Premissas
A spec (§22) não promete prova automática de obediência das skills por Claude/Codex reais, subida de app de projeto real ou custo de rodada. Esses itens continuam riscos declarados, sem tarefa manual, smoke externo ou teste opt-in.

## Testes atribuídos
- [x] **V-11a**: write_file textual antigo e novo passo binário explícito → preserva texto/evento file_edit e grava PNG com bytes exatos; encoding/conteúdo inválido é recusado sem arquivo corrompido · runtime e FS temporário reais.
- [x] **V-11b**: Seed com Revisão aprovada e operadora com acesso ao repositório → pela UI inicia QA, vê plano com fluxograma realmente desenhado, Reprovada com captura carregada no ponto citado, Executando e Aprovado na rodada 2 sem reload · Playwright/app/worker/Postgres reais, runtime e GitHub roteirizados.
- [x] **V-11c**: Sessão aberta em ambiente E2E após ampliar contexto → qa-report/qa-execution estão presentes junto das skills anteriores; fluxo terminal-execution existente permanece verde · contexto/worker reais.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

### Correção M-3 — 2026-11-29
- Removido `test.slow()`; `pnpm --dir apps/web e2e:prepare` passou. Três execuções de `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts`: passou em 18,8 s; falhou por timeout aos 30 s aguardando a aprovação da rodada 2; passou em 18,0 s. Nenhum teste pulou.
- Na execução que falhou, o log registrou 13,1 s entre o início da etapa de teste e a leitura do relatório, contra 2,1 s na terceira execução; a abertura da sessão de execução levou 2,0 s contra 0,13 s. Um teste de integração rodou em paralelo na segunda execução, enquanto a terceira rodou sem essa concorrência. Isso indica contenção como hipótese, mas não identifica sua causa específica; a jornada ainda precisa de investigação sob carga, sem aumentar o timeout.

### 07.1 — 2026-11-29
- Resultado: `pnpm --dir packages/api exec vitest run src/infra/terminal/scriptedFileStep.test.ts` → 10 testes passando (saída 0; os 4 anteriores seguem verdes), mais `scriptedSessionSteps.test.ts` (14 no total, saída 0).
- Contrato: o passo `write_file` ganhou o campo explícito `encoding: "utf8" | "base64"` (padrão `utf8`, sem inferir pela extensão). Com `base64` grava os bytes exatos e não emite o evento de texto; base64 inválido (caracteres, tamanho, vazio) ou codificação desconhecida falha o roteiro antes de criar o arquivo, sem arquivo corrompido. O caminho continua preso ao clone. A capacidade existe só no runtime roteirizado (que só liga em `NODE_ENV=test`).
- Fixtures: `e2e/fixtures/qaCycleScripts.ts` (roteiro do QA — plano com fluxograma, PNG 1×1 real, relatório 1 reprovado e relatório 2 aprovado — e roteiro da Execução, que espera uma mensagem antes de gravar `etapa: qa`, para o estado Executando ficar observável) e `ScriptPurpose` (`qa`, `qa_execute`) em `sessionScript.ts`.
- Desvio: `scriptedSessionSteps.ts` só ganhou o tipo do campo (não há schema Zod no roteiro; a validação mora no passo).


### 07.2 — 2026-11-29
- `pnpm --dir apps/web e2e:prepare` → banco `flow_dev_e2e` recriado e migrado (saída 0).
- `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts` → 4 passed, 0 skipped, 0 failed, em três execuções seguidas (41–48 s no total; o V-11b levou 26–30 s cada). Uma execução anterior, com a máquina em carga (load average ≈ 8,8, esperas de WAL do Postgres de vários segundos), estourou os 30 s padrão. A rota fria `/api/qa-images/:id` foi aquecida em `warmUpServer.ts`; as medições posteriores e a limitação da investigação estão em Correção M-3 acima. O teste usa o timeout padrão.
- V-11b prova pela UI: iniciar QA, plano com fluxograma desenhado de verdade (`role=img`, "Fluxograma de login.md", SVG com o texto do nó), rodada 1 "Reprovada" com a captura carregada (`complete` e `naturalWidth > 0`, no ponto citado pelo relatório), "Rodada 1 · Executando com Claude Code · Opus · Médio" (a Execução espera uma mensagem enviada pelo terminal, sem `sleep`) e "Aprovado na rodada 2" com o relatório do reteste, sem recarregar a página. Runtime e GitHub roteirizados; app, worker, banco e autenticação reais; a operadora vem de `seed.operator()` e a revisão aprovada de `seedApprovedReviewCycle`.
- V-11c: `terminal-execution.spec.ts` (V-10a/V-32g) estava em `test.fixme` por "verificação do GitHub"; troquei para `seed.operator()` e o teste passou a rodar de verdade (a skill e2e-environment manda isso), depois de corrigir dois desvios antigos: o diálogo agora se chama "Iniciar sessão" (campo Prompt por `textbox`) e a lista de skills esperada ganhou `flow-pull-request`, `qa-execution` e `qa-report`. O contexto da sessão contém as duas skills de QA junto das anteriores.
- Outros gates (todos com saída 0): `pnpm --dir packages/api test` → 172 arquivos, 1100 testes; `pnpm --dir packages/api test:integration` → 284 arquivos passando e 2 pulando (5 testes pulados, opt-in/ambiente; nada desta feature), 1197 testes passando; `pnpm --dir apps/web test` → 151 arquivos, 896 testes; `pnpm typecheck`; `pnpm lint` (só `apps/web` tem script `lint`); `pnpm build` (rota `/api/qa-images/[imageId]` presente).
- Arquivos: `e2e/qa-cycle.spec.ts`, `e2e/fixtures/qaCycleSeed.ts` (criados), `e2e/warmUpServer.ts` (aquece `/api/qa-images`), `e2e/terminal-execution.spec.ts` (ver acima). `workSeed.ts` e `taskSetSeed.ts` não precisaram de extensão.
- Limitações: continuam sem prova automática a obediência das skills reais em Claude/Codex, a subida do app de projeto real e o custo de uma rodada (§22); a revisão spec-conformance da feature inteira ainda não foi executada.

### Correção I-1 da review-003 — 2026-11-29
- Medição anterior à mudança: `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts --trace on` → 1 passed, 0 skipped, V-11b em 18,7 s. O trace mostra 1,48 s da navegação às configurações até o clone verificado, 4,58 s esperando o fluxograma e 5,00 s esperando a aprovação; o worker registrou leituras de etapas de 2,245 s, 2,099 s, 4,996 s e 2,165 s. Na review-003, com os dois specs, houve timeout e duas passagens em 27,6 s e 29,5 s.
- O vínculo do clone pela UI é preparação externa ao QA e já é coberto pelo E2E-010; foi substituído por seed do checkout verificado para a operadora e projeto, preservando o repositório Git real e as asserções do QA. A variabilidade observada resulta da soma do preparo/UI, das transições assíncronas do worker e das leituras periódicas, ampliada pela carga; a medição não identifica uma causa única da contenção.
- `pnpm --dir apps/web e2e:prepare` → saída 0. `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts` → três execuções seguidas, cada uma 4 passed, 0 failed, 0 skipped, saída 0; V-11b em 29,4 s, 24,5 s e 25,3 s. Logs do worker com horários registraram início → conclusão dos ciclos em 15,7 s, 11,5 s e 12,0 s, respectivamente; a leitura do plano na primeira levou 5,730 s contra 1,359 s e 2,355 s nas seguintes.
- `pnpm --dir apps/web test` → 151 arquivos e 896 testes passando, saída 0; `pnpm typecheck` → API e web passaram, saída 0.
- Limitação: a primeira execução passou a apenas 0,6 s do limite de 30 s; três passagens não demonstram margem confortável sob carga. Não houve aumento de timeout, redução de workers ou alteração do intervalo de leitura do produto. A estabilidade sob carga continua para decisão da operadora.
