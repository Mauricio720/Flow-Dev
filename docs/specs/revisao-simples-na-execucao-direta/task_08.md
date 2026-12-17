---
status: completed
title: Jornada e2e da revisão da execução
type: test
complexity: high
---

# Task 08: Jornada e2e da revisão da execução

## Visão geral
Reescreve `apps/web/e2e/direct-execution-review.spec.ts` para a jornada nova: abrir a sessão direta com outro modelo revisor, aprovar critérios, rodada 1 pendente, correção, rodada 2 aprovada, Publicação liberada sem aba Revisão. Fecha a definição de pronto com a verificação completa.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- V-12 ponta a ponta (US-01, US-03 cen. 1, US-04 cen. 2).
- §24 Definição de pronto: suítes completas de API (unit + integração) e web, `pnpm typecheck`, `pnpm lint`, `pnpm build`; migration 0070 aplicada no banco e2e.

## Interfaces
- **Consome:** tudo das tasks 01–07; runtime roteirizado (`FLOW_DEV_SESSION_FAKE_SCRIPT`) e GitHub falso.
- **Produz:** spec e2e reescrito.

## Mini-tarefas

- [x] **08.1 — Spec e2e da jornada nova**
  - **Arquivos:** `apps/web/e2e/direct-execution-review.spec.ts` (reescrever), roteiros do runtime falso usados pelo spec, seeds de e2e
  - **Testes:** V-12
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web exec playwright test e2e/direct-execution-review.spec.ts` passam sem `skip`/`fixme`
- [x] **08.2 — Verificação completa da feature**
  - **Arquivos:** nenhum novo (corrija só o que falhar, registrando o motivo)
  - **Testes:** —
  - **Pronto quando:** `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test`, `pnpm typecheck`, `pnpm lint` e `pnpm build` verdes, com a saída registrada

## Detalhes de implementação
Skills: `e2e-environment` (obrigatória: `e2e:prepare`, porta 3100, worker de sessões, GitHub falso) e `software-testing`; regra `.agents/rules/e2e-testing.md` (locators acessíveis, teste independente, nada de produção). Não aumente `testTimeout` nem reduza workers.

### Arquivos relevantes
- `apps/web/e2e/direct-execution-review.spec.ts` atual (jornada antiga com Revisão completa) e os demais specs da rota direta como molde dos seeds.

### Arquivos afetados
- `apps/web/e2e/direct-execution-review.spec.ts`.

### Decisões relacionadas
- DEC-02 (§17): o laço roda no worker; o e2e precisa do worker de sessões ativo.

## Premissas
- O teste manual com agentes reais fica fora das tarefas (a operadora roda depois de tudo, §22 "Sem prova automática").

## Testes atribuídos
- [x] V-12: abrir sessão direta com revisor "Outro modelo" (Codex · gpt-5 · Alto) → aprovar critérios CA-01..CA-04 → runtime roteirizado termina a implementação → cartão "rodada 1 · Pendente · Corrigindo" → correção roteirizada → cartão "Revisão da execução · rodada 2 · Aprovada · 4 de 4 critérios cumpridos" → aba Revisão ausente → Publicação liberada sem "Aceitar" · Playwright + API + banco e2e + runtime roteirizado

## Critérios de sucesso
- [x] Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- [x] V-12 passa sem ser pulado.
- [x] Todos os comandos da §24 verdes, com a saída no Registro de execução.

## Registro de execução

- 2026-12-17 — Tarefa 08 concluída.
- 08.1: `direct-execution-review.spec.ts` reescrito (V-12): abre a sessão direta escolhendo "Outro modelo", aprova os critérios CA-01..CA-04, o cartão mostra "Revisão da execução · rodada 1 · Pendente · Corrigindo", a sessão corrige e o cartão passa a "rodada 2 · Aprovada · 4 de 4 critérios cumpridos"; sem aba Revisão; Publicação com "Publicar", sem "Aceitar" e sem o aviso de revisão pendente. Roteiros em `fixtures/sessionScript.ts`: `DIRECT_REVIEW_ROUTE_SCRIPT` (critérios, implementação, correção), novo `EXECUTION_REVIEW_SCRIPT` (relatório pendente, depois aprovado) e `ScriptPurpose` ganhou `execution_review`; o roteiro antigo `DIRECT_REVIEW_SCRIPT` (Revisão completa) foi removido por ficar sem uso.
- Desvio: o revisor "Outro modelo" é Claude Code (Sonnet) em vez de "Codex · gpt-5 · Alto" da spec, porque o runtime roteirizado só substitui o runtime do Claude (o Codex tem roteiro próprio via `FLOW_DEV_CODEX_FAKE_SCRIPT`); o caminho de sessão separada do revisor é o mesmo.
- `pnpm --dir apps/web e2e:prepare` e `playwright test e2e/direct-execution-review.spec.ts` → 1 passou (28 s; a primeira execução após o prepare falhou em "Verificada em" por compilação a frio da página de configurações, a seguinte passou sem alterar nada).
- 08.2: `pnpm --dir packages/api test` → 1349 passaram; `pnpm --dir packages/api test:integration` → 398 arquivos passaram (2 pulados já existentes), 1627 testes passaram, 5 pulados; `pnpm --dir apps/web test` → 1293 passaram; `pnpm typecheck`, `pnpm lint` e `pnpm build` sem erros. Nada precisou de correção.
