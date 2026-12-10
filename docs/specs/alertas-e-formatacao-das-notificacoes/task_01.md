---
status: completed
title: Conversor do texto do agente
type: backend
complexity: medium
---

# Task 01: Conversor do texto do agente

## Visão geral
Cria o módulo puro `agentText` da API: separa o frontmatter do texto do agente, lê o `verdict` e converte o Markdown em HTML do Telegram, HTML do e-mail e texto simples. É a base das mensagens formatadas (tarefas 02 e 03) e concentra as regras de segurança (NFR-05).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-016: QUANDO o texto do agente começar com frontmatter, o sistema DEVE retirá-lo e expor o `verdict`, se houver (B-07).
- REQ-018: O sistema DEVE converter o Markdown para o HTML do Telegram: títulos em negrito; negrito, itálico, tachado e código em linha; blocos de código; citações; listas com "•" ou número; links `http`/`https` clicáveis e os demais só como texto; tabelas como bloco de código; imagens pelo texto alternativo; HTML do agente como texto. As tags abertas são fechadas (B-08).
- REQ-020 (parte): `telegramVisibleLength` mede os caracteres visíveis (sem tags, entidades contadas como 1).
- REQ-023 (parte): `toEmailHtml` renderiza títulos, parágrafos, listas e citações, com HTML do agente como texto e só links `http`, `https` ou `mailto`; `toPlainText` tira a marcação.
- NFR-05: nenhum HTML vindo do agente é interpretado.
- DEC-05: `marked` `^16.4.2` (mesma versão do `apps/web`) entra em `packages/api`; frontmatter lido com `readFlatFrontmatter`.

## Interfaces
- **Consome:** `readFlatFrontmatter` de `packages/api/src/application/services/tasks-set/flatFrontmatter.ts`; `marked` (`Marked`, renderizador próprio).
- **Produz** (em `packages/api/src/application/services/notifications/agentText*.ts`, exportado por `agentText.ts`):
  - `type AgentTextParts = { verdict: string | null; body: string }`
  - `splitAgentText(raw: string): AgentTextParts`
  - `toTelegramHtml(markdown: string): string`
  - `toEmailHtml(markdown: string): string`
  - `toPlainText(markdown: string): string`
  - `telegramVisibleLength(html: string): number`

## Mini-tarefas

- [x] **01.1 — Dependência `marked` e `splitAgentText` (frontmatter e veredito)**
  - **Arquivos:** `packages/api/package.json` e `pnpm-lock.yaml` (`pnpm --dir packages/api add marked@^16.4.2`), `packages/api/src/application/services/notifications/agentText.ts` (criar), `packages/api/src/application/services/notifications/agentTextSplit.ts` (criar), `packages/api/src/application/services/notifications/agentTextSplit.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/notifications/agentTextSplit.test.ts` passa
- [x] **01.2 — `toTelegramHtml` e `telegramVisibleLength`**
  - **Arquivos:** `packages/api/src/application/services/notifications/agentTextTelegram.ts` (criar; quebre em `agentTextTelegramRenderer.ts` se passar de 100 linhas), `packages/api/src/application/services/notifications/agentTextEscape.ts` (criar: escape de HTML e filtro de protocolo), `packages/api/src/application/services/notifications/agentTextTelegram.test.ts` (criar)
  - **Testes:** V-01d, V-01e, V-01f, V-01g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/notifications/agentTextTelegram.test.ts` passa
- [x] **01.3 — `toEmailHtml` e `toPlainText`**
  - **Arquivos:** `packages/api/src/application/services/notifications/agentTextEmail.ts` (criar), `packages/api/src/application/services/notifications/agentTextPlain.ts` (criar), `packages/api/src/application/services/notifications/agentTextEmail.test.ts` (criar)
  - **Testes:** V-04c, V-01j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/notifications/agentTextEmail.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Use uma instância `new Marked({ renderer })` por saída, nunca o `marked` global. No renderizador do Telegram, o Telegram só aceita `b`, `i`, `s`, `u`, `code`, `pre`, `blockquote` e `a`: parágrafos e listas viram texto com `\n`; o token `html` vira texto escapado. Como o texto chega já cortado em 3.000 caracteres, o `marked` fecha blocos e ênfases incompletos pela própria árvore de tokens; o teste B-08 prova isso. O frontmatter só conta se for a primeira coisa do texto (`---` na primeira linha).

### Arquivos relevantes
- `packages/api/src/application/services/tasks-set/flatFrontmatter.ts`: leitor de frontmatter que tolera títulos sem aspas.
- `apps/web/src/features/issues/assigned-work/markdownRenderers.ts`: padrão de renderizador seguro do web (não importe; DEC-05).

### Arquivos afetados
- `packages/api/package.json`: nova dependência `marked`.

### Decisões relacionadas
- DEC-05 (spec §17): `marked` na API com renderizadores próprios.
- DEC-06: o texto continua cru no registro; a conversão é só na montagem.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-01a: relatório da captura (`---` / `title: "Revisão de conformidade 002: Aba Teste manual (Issue #41)"` / `type: chore` / `complexity: low` / `verdict: APROVADO COM RESSALVAS` / `lotes: 1` / `---` + Markdown) → `verdict = "APROVADO COM RESSALVAS"` e `body` começa em `# Revisão de conformidade 002`, sem nenhuma linha `title:`, `type:`, `complexity:` ou `lotes:` · função pura
- [ ] V-01b: texto sem frontmatter → `verdict = null`, `body` idêntico à entrada (B-07) · função pura
- [ ] V-01c: frontmatter sem `verdict` → `verdict = null` e o frontmatter some do `body` (B-07) · função pura
- [ ] V-01d: `# Título`, `**n**`, `*i*`, `~~s~~`, `` `HEAD` ``, bloco ```ts, `> citação`, lista `- a` e `1. b`, tabela, `![alt](x.png)` → `<b>Título</b>`, `<b>n</b>`, `<i>i</i>`, `<s>s</s>`, `<code>HEAD</code>`, `<pre>`…, `<blockquote>`…, "• a", "1. b", tabela dentro de `<pre>`, "alt"; nenhum `#`, `>` de citação ou `**` sobra · função pura
- [ ] V-01e: corte no meio de um bloco ``` (sem o fechamento) e no meio de `**negr` → todas as tags abertas aparecem fechadas no HTML (B-08) · função pura
- [ ] V-01f: `<script>alert(1)</script>` no texto → aparece como `&lt;script&gt;…`; `[x](javascript:alert(1))` → só "x", sem `<a>`; `[y](https://a.b)` → `<a href="https://a.b">y</a>` (NFR-05) · função pura
- [ ] V-01g: `telegramVisibleLength("<b>a&amp;b</b>")` → 3 · função pura
- [ ] V-04c: `toEmailHtml` com `<script>` e links `javascript:` / `mailto:x@y.z` → script como texto, link `javascript:` sem `href`, `mailto` mantido; títulos viram `<h*>`, listas `<ul>/<ol>`, citação `<blockquote>` (REQ-023) · função pura
- [ ] V-01j: `toPlainText` do relatório da captura → sem `#`, `>` de citação ou `**`, texto e quebras de linha preservados · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `marked` declarado em `packages/api/package.json` com `^16.4.2`.
- Typecheck e lint do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 01.1 — `rtk pnpm --dir packages/api add 'marked@^16.4.2'` concluiu; o comando "Pronto quando" como escrito não encontrou testes porque Vitest já estava no diretório `packages/api`. A forma equivalente `rtk pnpm --dir packages/api exec vitest run src/application/services/notifications/agentTextSplit.test.ts` passou (1 arquivo, 3 testes). `marked` está declarado em `packages/api/package.json` e no lockfile.
- 01.2 — O comando "Pronto quando" com caminho `packages/api/src/...` não encontrou testes pelo cwd do pacote. O equivalente `rtk pnpm --dir packages/api exec vitest run src/application/services/notifications/agentTextTelegram.test.ts` passou (1 arquivo, 4 testes), cobrindo Markdown, fechamento após cortes, escape/filtro de links e tamanho visível.
- 01.3 — O comando "Pronto quando" com caminho `packages/api/src/...` não encontrou testes pelo cwd do pacote. `rtk pnpm --dir packages/api exec vitest run src/application/services/notifications/agentTextEmail.test.ts` passou inicialmente com o caminho corrigido após ajustar o teste; a execução conjunta de `agentTextEmail`, `agentTextSplit` e `agentTextTelegram` passou (3 arquivos, 9 testes), seguida de `rtk pnpm --dir packages/api typecheck` sem erros. `rtk pnpm lint` saiu com código 0, mas o único script de lint executou `eslint` sem arquivos e mostrou a ajuda; `packages/api` não define script de lint, então não há lint efetivo configurado para este pacote.
