# Instruções para agentes — Flow Dev

Estas instruções valem para todo o monorepo. Ao trabalhar em `apps/web`, leia também `apps/web/AGENTS.md`.

## Contexto do projeto

- `apps/web`: aplicação Next.js com App Router, React e Tailwind.
- `packages/api`: contratos, procedimentos tRPC e camadas de backend.
- `apps/web/PRODUCT.md` descreve o produto; `apps/web/DESIGN.md` orienta mudanças visuais.
  Confirme no código antes de tratar uma integração descrita no produto como implementada.

## Rules

- Leia e aplique `.agents/rules/code-standards.md` em todo código novo ou alterado.
- Ao criar ou revisar testes end-to-end, leia e aplique `.agents/rules/e2e-testing.md`.
- As cópias em `.claude/rules/` atendem ao Claude e devem permanecer iguais às de `.agents/rules/`.

## Skills: quando usar

As skills locais ficam em `.agents/skills/<nome>/SKILL.md`; o Claude encontra as mesmas skills em `.claude/skills/<nome>/SKILL.md`. Leia a skill aplicável antes de implementar. Use mais de uma quando a tarefa atravessar camadas.

| Tarefa | Skill obrigatória |
| --- | --- |
| Criar, mover ou revisar arquivos de frontend no Next.js; decidir onde ficam páginas, componentes, hooks ou providers | `nextjs-folder-structure` |
| Criar ou alterar operações de backend, controllers, serviços, DAOs, repositórios ou integrações | `layered-backend` |
| Criar, alterar ou consumir procedimentos tRPC, routers, contexto, middleware ou tratamento de erros tRPC | `trpc-nextjs` |
| Criar, rodar, depurar ou destravar testes Playwright (`apps/web/e2e`), inclusive jornadas da operadora e specs que pulam ou caem no login | `e2e-environment` |
| Criar, modificar, avaliar ou otimizar uma skill | `skill-creator` |

Em uma funcionalidade tRPC ponta a ponta, combine `nextjs-folder-structure` para o frontend, `trpc-nextjs` para a fronteira de transporte e `layered-backend` para a lógica e os dados.

## Como rodar a aplicação

- `pnpm start` é o modo de uso diário. Ele refaz o build só quando o código ou o `.env.local` mudou, sobe a web em produção e roda os quatro workers em um processo. Mudanças no código só aparecem depois de reiniciar.
- `pnpm dev` é para alterar o próprio Flow Dev: tem recarga automática e gasta bem mais memória. Não rode os dois ao mesmo tempo.
- Nas sessões abertas pelo Flow Dev, testes, typecheck, lint e build esperam vaga em uma fila da máquina: 1 vaga até 16 GB e 2 em 32 GB. `FLOW_DEV_HEAVY_COMMANDS` no `apps/web/.env.local` muda o limite.

## Verificação

Execute as verificações pertinentes à mudança. Os comandos do monorepo são `pnpm lint`, `pnpm typecheck` e `pnpm build`; confira os scripts de cada pacote antes de escolher. Reporte o que foi executado e qualquer limitação.

A verificação é dividida em dois momentos. Se o pedido reservar a suíte completa para a Regressão, essa divisão prevalece sobre specs, tarefas e skills que peçam a suíte completa.

Durante o trabalho (implementação, revisão, QA e correções):

- Rode só os testes da feature: os que o trabalho criou ou alterou, os que cobrem diretamente os arquivos alterados (`pnpm --dir <pacote> exec vitest run <arquivo>`) e os e2e dos fluxos que ele muda.
- Rode o `typecheck` e o `lint` dos pacotes alterados. Não rode typecheck a cada edição; agrupe as edições e verifique uma vez.
- Deixe os e2e para o fim, depois que o typecheck, o lint e os outros testes passarem. Rode todos em um só comando, sem outros testes ao mesmo tempo, e não repita um que já passou se o código do fluxo dele não mudou.
- Se um e2e falhar, repita só ele, uma vez e sozinho. Se passar, registre como instável e siga; se falhar de novo, leia o `error-context.md` antes de mudar algo.
- Não rode a suíte completa de nenhum pacote nem o e2e completo. `pnpm build` só entra quando a tarefa altera rotas ou configuração de build.

Na Regressão, antes da publicação:

- Rode a suíte completa de cada pacote: `test`, e `test:integration` em `packages/api`. Repita só o que falhou até corrigir.
- Não rode o e2e completo. Os e2e da feature já rodaram durante o trabalho.

Fora do fluxo das issues, na `main`:

- O e2e completo (`pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e`) roda uma vez por dia ou antes de uma entrega maior, com nenhum outro Playwright em andamento. Uma falha que se repete com o teste sozinho vira correção própria.

Em qualquer momento:

- Antes do primeiro Playwright da sessão (e depois de cada migration nova), rode `pnpm --dir apps/web e2e:prepare`; detalhes na skill `e2e-environment`. Spec pulado não conta como verificado.
- Não aumente `testTimeout` nem reduza workers para contornar lentidão; investigue a causa. O número padrão de workers vem da memória da máquina (`packages/api/src/infra/machine/machineCapacity.ts`); para uma rodada com mais, use `VITEST_MAX_WORKERS` ou `--workers` do Playwright.
- `pnpm --dir packages/api test:integration` sobe sozinho um PostgreSQL descartável em memória (precisa de `pg_config`, `initdb` e `pg_ctl` instalados) e leva cerca de um minuto. Não defina `TEST_DATABASE_URL` localmente: com ela a suíte usa o servidor indicado e fica várias vezes mais lenta.

## Migrations na main

O hook `.githooks/post-merge` roda em todo `git pull` ou merge que atualiza a `main` e chama `scripts/migrate-main.sh`: ele compara o journal com o banco do `apps/web/.env.local` (a VPS), faz o backup e só então aplica as pendentes. Sem pendências, nada é executado; em outras branches o hook não age.

- Ative uma vez por máquina com `pnpm hooks:install`. O backup depende do serviço de usuário `flow-dev-db-backup`; sem ele nada é aplicado.
- Se falhar, ou se a migration entrou por commit direto na `main`, rode `pnpm db:migrate-main`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
