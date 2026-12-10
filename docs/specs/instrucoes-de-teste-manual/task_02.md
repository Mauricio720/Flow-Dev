---
status: completed
title: Relatório de teste manual e skill manual-test-guide
type: backend
complexity: medium
---

# Task 02: Relatório de teste manual e skill manual-test-guide

## Visão geral
Entrega o parser que valida o relatório e extrai o bloco de preparo (§7.3, §15.2), a porta que lê e apaga `.flow-spec/teste-manual/<id>.md` e a skill `manual-test-guide` que a sessão de geração usa. São peças puras ou de arquivo, sem dependência da tabela.

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §7.3: seções fixas Preparar, O que testar, Como testar e Produção (com Variáveis de ambiente, Migrations, Pacotes e Outros); relatório válido tem até 100 KB e as quatro seções; motivos exatos "A sessão terminou sem as instruções.", "As instruções passaram de 100 KB." e "As instruções vieram sem a seção <nome>.".
- §7.3 / REQ-027 (parte de dados): preparo com até 10 passos de uma linha com até 300 caracteres, URL opcional `http(s)` em `localhost`, `127.0.0.1` ou `[::1]`; fora disso o preparo inteiro vira `null` e o resto vale.
- §15.2: um único bloco `flow-dev-teste-manual`; mais de um bloco descarta o preparo; convenção de `routeSwitchBlock.ts`.
- REQ-006 (parte da skill) e NFR-02: a skill escreve o relatório no formato do §15.2, lista só nomes de variáveis, proíbe comandos que apagam dados e pede porta livre na URL (§21).
- §24: `.claude/skills/manual-test-guide/` idêntica a `.agents/skills/manual-test-guide/`.

## Interfaces
- **Consome:** `ManualTestPrepare` (task_01) — se a task_01 ainda não terminou, declare o tipo localmente com o mesmo formato e troque o import ao integrar; `FLOW_DEV_SKILLS` em `packages/api/src/application/terminal/sessionContext.ts`.
- **Produz:**
  - `parseManualTestReport(markdown: string, sizeBytes: number): { ok: true; content: string; prepare: ManualTestPrepare | null } | { ok: false; reason: string }` em `packages/api/src/application/services/manual-test/manualTestReport.ts` (bloco de preparo em `manualTestPrepareBlock.ts`).
  - `MANUAL_TEST_REPORT_DIR = ".flow-spec/teste-manual"` e a porta `ManualTestReportFiles { read({ folder, guideId }): Promise<string | null>; remove({ folder, guideId }): Promise<void> }` em `packages/api/src/application/manual-test/manualTestReportFiles.ts`; implementação `FsManualTestReportFiles` em `packages/api/src/infra/manual-test/fsManualTestReportFiles.ts`.
  - `"manual-test-guide"` em `FLOW_DEV_SKILLS`.

## Mini-tarefas

- [x] **02.1 — Bloco de preparo `flow-dev-teste-manual`**
  - **Arquivos:** `packages/api/src/application/services/manual-test/manualTestPrepareBlock.ts` (criar), `manualTestPrepareBlock.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/manual-test/manualTestPrepareBlock.test.ts` passa
- [x] **02.2 — Validação do relatório (seções e tamanho)**
  - **Arquivos:** `packages/api/src/application/services/manual-test/manualTestReport.ts` (criar), `manualTestReport.test.ts` (criar)
  - **Testes:** V-01e, V-01f, V-01g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/manual-test/` passa
- [x] **02.3 — Arquivos do relatório (ler e apagar)**
  - **Arquivos:** `packages/api/src/application/manual-test/manualTestReportFiles.ts` (criar), `packages/api/src/infra/manual-test/fsManualTestReportFiles.ts` (criar), `packages/api/src/infra/manual-test/fsManualTestReportFiles.test.ts` (criar)
  - **Testes:** RF-01
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/manual-test/fsManualTestReportFiles.test.ts` passa
- [x] **02.4 — Skill `manual-test-guide` e registro em `FLOW_DEV_SKILLS`**
  - **Arquivos:** `.claude/skills/manual-test-guide/SKILL.md` (criar), `.agents/skills/manual-test-guide/SKILL.md` (criar, cópia idêntica), `packages/api/src/application/terminal/sessionContext.ts`, `packages/api/test/session-context-manual-test-skill.test.ts` (criar, no molde de `session-context-publication-skill.test.ts`)
  - **Testes:** SK-01, SK-02
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-context-manual-test-skill.test.ts` passa; `diff -r .claude/skills/manual-test-guide .agents/skills/manual-test-guide` sem saída; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** use a skill `skill-creator` para escrever a SKILL.md (formato do §15.2, regras do §7.3 e dos Riscos do §21).

## Detalhes de implementação
Espelhe `publicationReport.ts` (validação e motivos) e `fsPublicationReportFiles.ts` (leitura e remoção). O parser do bloco segue `routeSwitchBlock.ts`. Motivos em constantes nomeadas.

### Arquivos relevantes
- `packages/api/src/application/services/publication/publicationReport.ts` e `.test.ts`.
- `packages/api/src/infra/publication/fsPublicationReportFiles.ts`.
- `routeSwitchBlock.ts` (procure no pacote api): convenção do bloco com rótulo.

### Arquivos afetados
- `packages/api/src/application/terminal/sessionContext.ts`: `manual-test-guide` em `FLOW_DEV_SKILLS`.

### Decisões relacionadas
- DEC-01, DEC-02, DEC-04 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-01a: relatório válido com bloco de URL `http://localhost:3000/settings` e 3 passos → `ok` com `prepare = { url, steps: [3 passos] }` · parser puro
- [ ] V-01b: bloco com 11 passos, ou um passo com mais de 300 caracteres → `ok` com `prepare = null`, conteúdo mantido · parser puro
- [ ] V-01c: URL `https://evil.com` (e `ftp://localhost`) → `prepare = null`; `http://[::1]:3000` e `http://127.0.0.1` aceitas · parser puro
- [ ] V-01d: dois blocos `flow-dev-teste-manual` → `prepare = null`; bloco sem `url:` → `url: null` com os passos · parser puro
- [ ] V-01e: relatório sem a seção "Produção" → `{ ok: false, reason: "As instruções vieram sem a seção Produção." }` · parser puro
- [ ] V-01f: relatório com 101 KB → reason "As instruções passaram de 100 KB." · parser puro
- [ ] V-01g: conteúdo ausente (`null` do leitor) → reason "A sessão terminou sem as instruções." · parser puro
- [ ] RF-01: `read` de `<pasta>/.flow-spec/teste-manual/<id>.md` devolve o texto; outro id → `null`; `remove` apaga só esse arquivo · pasta temporária real
- [ ] SK-01: contexto da sessão `manual_test` disponibiliza a skill `manual-test-guide` · builder real
- [ ] SK-02: as duas cópias da skill são idênticas (teste lê os dois diretórios e compara) · sistema de arquivos

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Skill presente nas duas pastas e idêntica.
- Typecheck do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-09 · 02.4 · Skill de geração com formato, limites de segurança e privacidade; cópia espelhada e registro em `FLOW_DEV_SKILLS`; teste do builder de sessão e de igualdade. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-context-manual-test-skill.test.ts` passou (2 testes); `diff -r .claude/skills/manual-test-guide .agents/skills/manual-test-guide` sem saída; `pnpm --dir packages/api typecheck` passou.
- 2026-12-09 · 02.3 · Porta e implementação de filesystem com UUID validado; teste com diretório temporário provando leitura direcionada e remoção só do arquivo pedido. `pnpm --dir packages/api exec vitest run src/infra/manual-test/fsManualTestReportFiles.test.ts` passou (1 teste).
- 2026-12-09 · 02.1 · Parser do bloco de preparo com contagem de blocos, URL loopback, máximo de passos e tamanho por linha; V-01a–d. `pnpm --dir packages/api exec vitest run src/application/services/manual-test/manualTestPrepareBlock.test.ts` passou (4 testes).
- 2026-12-09 · 02.2 · Validação das seções obrigatórias, limite de 100 KB e relatório ausente; V-01e–g. `pnpm --dir packages/api exec vitest run src/application/services/manual-test/` passou (7 testes).
