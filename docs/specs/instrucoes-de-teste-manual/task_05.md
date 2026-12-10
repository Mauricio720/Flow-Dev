---
status: completed
title: Router manualTest e lançador do desktop
type: backend
complexity: high
---

# Task 05: Router manualTest e lançador do desktop

## Visão geral
Entrega a fronteira tRPC `manualTest.get`/`manualTest.open` e o `DesktopTestLauncher` que grava o script, abre o `gnome-terminal`, o `code` e, quando a URL responde, o `xdg-open`. Também entrega o lançador dublê do e2e. É a parte que executa comandos na máquina: segurança em primeiro lugar (NFR-01, §18).

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §15.1: `get` → `ManualTestView | null` (`null` sem geração); `open` → `{ steps, url, notices }`; erros `FORBIDDEN` e `PRECONDITION_FAILED`.
- §7.1 / §18: `get` com autorização de leitura do trabalho; `open` exige operar e reivindicar com trabalho não encerrado, no controller; recusa com "Só a pessoa operadora pode abrir o projeto para testar." e log `manual_test.open_refused`.
- REQ-021, REQ-022: script com `set -u`, "Passo N de M: <comando>" antes de cada passo; em erro, "Falhou no passo N de M: <comando>" e `exec bash`; ao fim, `exec bash`.
- REQ-023: `code <pasta>`. REQ-024: verifica a URL a cada 2 s por até 180 s e chama `xdg-open` na primeira resposta HTTP, depois da resposta do pedido (NFR-03).
- REQ-025 / B-04: executa só a versão `ready` mais recente do banco; o pedido não carrega comandos; resposta traz os passos executados.
- REQ-026: pasta ausente → `PRECONDITION_FAILED` "A pasta do trabalho não existe mais nesta máquina."; `folderAvailable` calculado no servidor.
- REQ-027: preparo `null` → abre terminal e editor sem rodar passos.
- B-05: `gnome-terminal` ausente/sem display → "Não foi possível abrir um terminal nesta máquina."; B-06: avisos "O VS Code não foi encontrado." e "Não foi possível abrir o navegador."; B-08: em modo clone a pasta é o clone.
- NFR-01 / §18: `spawn` com argumentos, sem `shell: true`; script no diretório de estado com modo 0600; ambiente de `terminalEnvironment` sem `LD_PRELOAD`; log `manual_test.open` sem comandos.

## Interfaces
- **Consome:** `ManualTestGuideDao.findLatest`/`findLatestReady`, `ManualTestPrepare` (task_01); resolução da pasta de `publicationLaunch.ts`; autorização de `taskPublicationController.ts`/`qa` router.
- **Produz:**
  - Porta `DesktopTestLauncher { open(input: { folder: string; steps: string[]; url: string | null }): Promise<{ notices: string[] }> }` e erro `TerminalUnavailable` em `packages/api/src/application/manual-test/desktopTestLauncher.ts`.
  - `GnomeDesktopTestLauncher` em `packages/api/src/infra/manual-test/` (script em `manualTestScript.ts`, espera em `manualTestUrlWait.ts`).
  - `ManualTestController` em `packages/api/src/controllers/manualTestController.ts` e router `manualTest` em `packages/api/src/routers/manualTest.ts`, registrado em `routers/index.ts`, com os tipos `ManualTestView` exportados no contrato do pacote.
  - Lançador dublê `RecordingDesktopTestLauncher` que grava as chamadas em JSON num arquivo indicado pela variável `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`, escrita por `packages/api/test/e2e/prepareE2eEnvironment.ts` no `.env.e2e`.

## Mini-tarefas

- [x] **05.1 — Script do terminal**
  - **Arquivos:** `packages/api/src/infra/manual-test/manualTestScript.ts` (criar), `manualTestScript.test.ts` (criar)
  - **Testes:** V-07b, V-07g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/manual-test/manualTestScript.test.ts` passa
- [x] **05.2 — Lançador: terminal, editor e espera da URL**
  - **Arquivos:** `packages/api/src/application/manual-test/desktopTestLauncher.ts` (criar), `packages/api/src/infra/manual-test/gnomeDesktopTestLauncher.ts` (criar), `manualTestUrlWait.ts` (criar), `gnomeDesktopTestLauncher.test.ts` (criar)
  - **Testes:** V-07a, V-07c, V-07d, V-07e, V-07f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/manual-test/` passa
- [x] **05.3 — Controller e router `manualTest`**
  - **Arquivos:** `packages/api/src/controllers/manualTestController.ts` (criar), `manualTestOpenController.ts` (criar, se passar de 100 linhas), `packages/api/src/routers/manualTest.ts` (criar), `packages/api/src/routers/index.ts`, composição do lançador onde os outros controllers são montados, `packages/api/test/manual-test-open.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c, V-08d, V-08e, RT-01
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-open.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **05.4 — Lançador dublê do e2e**
  - **Arquivos:** `packages/api/src/infra/manual-test/recordingDesktopTestLauncher.ts` (criar), seleção pela variável na composição, `packages/api/test/e2e/prepareE2eEnvironment.ts`, `recordingDesktopTestLauncher.test.ts` (criar)
  - **Testes:** RL-01
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/manual-test/recordingDesktopTestLauncher.test.ts` passa; `pnpm --dir apps/web e2e:prepare` grava a variável no `.env.e2e`

## Detalhes de implementação
Siga as skills `layered-backend` e `trpc-nextjs`. O lançador espelha `zenityFolderPicker.ts` (spawn do desktop) e o ambiente de `terminalEnvironment`. Relógio e `fetch` injetados para testar a espera sem esperar 180 s.

### Arquivos relevantes
- `packages/api/src/infra/terminal/zenityFolderPicker.ts`.
- `packages/api/src/application/services/publication/publicationLaunch.ts` (pasta: worktree ou clone).
- `packages/api/src/controllers/taskPublicationController.ts` e `packages/api/src/routers/publication.ts`, `qa.ts`.

### Arquivos afetados
- `packages/api/src/routers/index.ts`, `packages/api/test/e2e/prepareE2eEnvironment.ts`.

### Decisões relacionadas
- DEC-04, DEC-05 (spec §17).

## Premissas
- O nome `FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG` não está na spec (§13 só diz "variável do `.env.e2e`"); se já houver convenção de nome para dublês de e2e, siga-a e registre.

## Testes atribuídos
- [ ] V-07b: script de 3 passos → contém `set -u`, "Passo 1 de 3: pnpm install" … na ordem, parada com "Falhou no passo N de M: <comando>" e `exec bash` · arquivo real do script
- [ ] V-07g: script gravado com modo 0600 no diretório de estado; passo contendo `$(rm -rf ~)` aparece literal, sem interpolação de dados do cliente · arquivo real
- [ ] V-07a: `open` → `spawn("gnome-terminal", ["--working-directory=<pasta>", "--", "bash", <script>])` sem `shell: true`, ambiente sem `LD_PRELOAD`; depois `spawn("code", [<pasta>])` · spawn dublê
- [ ] V-07c: URL responde no 3º poll (relógio controlado, 2 s cada) → `xdg-open <url>` chamado uma vez, depois da resposta de `open` · fetch e relógio dublês
- [ ] V-07d: 180 s sem resposta → `xdg-open` nunca chamado · idem
- [ ] V-07e: `ENOENT` no `gnome-terminal` → `TerminalUnavailable` · spawn dublê
- [ ] V-07f: `code` ausente → terminal aberto e `notices` com "O VS Code não foi encontrado."; `xdg-open` ausente → "Não foi possível abrir o navegador." · spawn dublê
- [ ] V-08a: operadora chama `open` → lançador dublê recebe os passos e a URL da versão `ready` mais recente do banco (mesmo que haja uma versão anterior) · controller + Postgres + pasta temporária
- [ ] V-08b: leitora chama `open` → `FORBIDDEN` com "Só a pessoa operadora pode abrir o projeto para testar." e lançador não chamado · idem
- [ ] V-08c: pasta removida → `PRECONDITION_FAILED` com "A pasta do trabalho não existe mais nesta máquina."; `get` devolve `folderAvailable: false` · idem
- [ ] V-08d: sem versão pronta → `PRECONDITION_FAILED` · idem
- [ ] V-08e: lançador lança `TerminalUnavailable` → `PRECONDITION_FAILED` "Não foi possível abrir um terminal nesta máquina." · idem
- [ ] RT-01: `get` sem geração → `null`; com `generating` sobre uma `ready` anterior → `latest.state = "generating"` e `ready` preenchido; leitora consegue `get` · controller + Postgres
- [ ] RL-01: lançador dublê grava `{ folder, steps, url }` por chamada no arquivo da variável e devolve `notices: []` · arquivo temporário

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Nenhum `shell: true` e nenhum comando vindo do cliente (conferir com `grep` no Registro).
- Typecheck do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-09 · 05.1 · Criador de script com linhas de progresso literais, parada no primeiro erro e shell interativo; teste para metacaracteres sem interpolação no processo de gravação. `pnpm --dir packages/api exec vitest run src/infra/manual-test/manualTestScript.test.ts` → passou (2 testes). Sem desvios.
- 2026-12-09 · 05.2 · Implementados lançador GNOME com spawn sem shell, script 0600, abertura do VS Code, espera assíncrona pela URL e avisos por ferramentas ausentes. `pnpm --dir packages/api exec vitest run src/infra/manual-test/` → passou (7 testes). Sem desvios.
- 2026-12-09 · 05.3 · Criados controller e router tRPC com leitura, permissão da operadora, versão pronta mais recente, resolução de checkout/worktree, pasta local, recusa/logs e mapeamento de erros; contrato exportado. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-open.test.ts` → passou (5 testes); `pnpm --dir packages/api typecheck` → passou. Sem desvios.
- 2026-12-09 · 05.4 · Adicionado lançador dublê que grava JSONL por chamada e seleção via variável E2E; `prepareE2eEnvironment.ts` define e limpa o arquivo no preparo. `pnpm --dir packages/api exec vitest run src/infra/manual-test/recordingDesktopTestLauncher.test.ts` → passou; `pnpm --dir apps/web e2e:prepare` → passou; busca confirmou a variável no `.env.e2e` e o log foi criado com modo `0600`. `pnpm --dir packages/api exec vitest run src/infra/manual-test/` → 4 arquivos/8 testes passaram; `rg 'shell: true'` nos arquivos do lançador/router/controlador → sem ocorrências. Sem desvios.
