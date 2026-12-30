# Spec: Conflitos com a base resolvidos antes da publicação

> **Status:** Em revisão · **Data:** 2026-12-29 · **Nível:** L4 — spec ancorada (Issue #76)
> **Contexto lido:** Issue #76; `docs/specs/etapa-de-regressao/spec.md` (DEC-05) e `docs/specs/publicacao-com-commits-e-pr/spec.md`; `packages/api/src/infra/worktrees`; `packages/api/src/application/services/{worktrees,review,publication,automation}`; `packages/api/test/base-branch-updater.test.ts`; skill `flow-pull-request`; histórico de merges e PRs do repositório (§1).

## Resumo para revisão

- **O que muda:** o trabalho com worktree nasce da base atualizada. Antes de cada rodada da Regressão, o Flow Dev traz a base para a branch da issue, e a IA resolve os conflitos sozinha, perguntando quando houver dúvida. Ao publicar, uma conferência final recusa o PR que abriria em conflito.
- **Por quê:** a atualização de hoje desiste em silêncio justamente quando há conflito, e a publicação não confere nada.
- **Decisões principais:** DEC-01 a integração é um passo do ciclo da Regressão; DEC-02 o git calcula o resultado antes de tocar na pasta; DEC-03 o trabalho sem commit continua sem commit; DEC-04 o servidor confere a resolução.
- **Riscos principais:** a IA resolver um conflito de forma errada (a suíte completa roda depois) e perder trabalho sem commit (cópia de segurança e restauração).
- **Como vamos verificar:** repositórios git reais e temporários, Postgres e uma jornada Playwright com conflito resolvido até a publicação liberada.
- **Pendências:** nenhuma. As premissas do §11 merecem a sua conferência.

---

# Parte 1 — Produto (o quê e por quê)

## 1. Contexto e problema

Refizemos os 37 merges do histórico do Flow Dev e olhamos a duração dos 31 PRs:

| Situação | Resultado |
|---|---|
| Merges com conflito | 7 |
| — `main` trazida para o trabalho de uma issue, já no fim | 3 (issues #16, #32 e #57), com 23, 5 e 5 arquivos |
| — `git pull` na `main` local, que tinha commits próprios | 4 |
| — merge de PR no GitHub | 0 |
| PRs abertos ao mesmo tempo | nenhum par |

O conflito vem da base que avança durante o trabalho, não de outros PRs abertos. O fluxo de hoje tem três lacunas:

1. A worktree nasce do commit local da pasta configurada, que pode estar atrasado.
2. Antes da Regressão, a branch só avança quando não há nada a conciliar. Com conflito, a rodada segue sobre a base antiga, sem aviso.
3. A publicação não confere conflitos. Eles aparecem só no GitHub, quando a worktree em geral já foi removida.

## 2. Usuários e papéis

- **Pessoa operadora:** acompanha a integração, responde às dúvidas da IA e publica.
- **Leitor do trabalho:** vê a integração e os avisos, sem ações.

## 3. Objetivos

- O-1: nenhum PR de trabalho com worktree abre em conflito com a base.
- O-2: a suíte completa roda sobre o código já integrado à base.
- O-3: a operadora vê cada conflito, como foi resolvido e por quê.
- O-4: nenhum trabalho sem commit se perde na integração.

## 4. Fora de escopo

- Acompanhar ou corrigir o PR depois de aberto: decisão da operadora.
- Corrigir conflitos com outros PRs abertos: criaria dependência de um trabalho que pode mudar. Só há aviso.
- Alterar o clone da operadora, inclusive o `git pull` na `main` local (4 dos 7 casos): o Flow Dev não mexe nessa pasta.
- Repetir Revisão ou QA depois de resolver um conflito: a Regressão basta.
- Painel de métricas: o registro de cada integração é suficiente.

## 5. Histórias de usuário

### US-01 — Começar da base atualizada (P2)
Como pessoa operadora, quero que a worktree nasça da base mais recente, para começar sem divergência.
- **Por que P2:** diminui os conflitos, mas não resolve os que surgem durante o trabalho.
- **Teste independente:** abrir a primeira sessão com a pasta configurada atrasada.
- **Cenários de aceite:**
  1. **Dado** a `main` local 3 commits atrás do GitHub, **quando** a primeira sessão cria a worktree, **então** ela nasce do commit mais recente e a `main` local não muda.
  2. **Dado** o GitHub fora do ar, **quando** a worktree é criada, **então** ela nasce do commit local, e o trabalho mostra que a base não foi conferida.
  3. **Dado** a `main` local com commits próprios e também atrasada, **quando** a worktree é criada, **então** ela nasce do commit local, com o aviso de que as duas divergiram.

### US-02 — Integrar a base antes da Regressão (P1)
Como pessoa operadora, quero que a IA resolva os conflitos com a base antes da suíte, para testar o código que vai para o PR.
- **Por que P1:** é o pedido central da Issue.
- **Teste independente:** iniciar a Regressão com a base alterando a mesma linha do trabalho.
- **Cenários de aceite:**
  1. **Dado** uma base que avançou em outros arquivos, **quando** a Regressão começa, **então** a base entra sem sessão de IA e a suíte roda sobre o resultado.
  2. **Dado** 2 arquivos em conflito, **quando** a Regressão começa, **então** a aba mostra "Resolvendo conflitos com a base", a IA os resolve e a rodada começa sozinha.
  3. **Dado** a resolução terminada, **quando** a pessoa abre a rodada, **então** ela vê, para cada arquivo, a decisão e o motivo.
  4. **Dado** duas regras de negócio incompatíveis, **quando** a IA não sabe qual manter, **então** ela pergunta na sessão, a operadora é avisada e a resolução continua com a resposta.
  5. **Dado** uma sessão que termina e deixa um arquivo com marcas de conflito, **quando** o Flow Dev confere, **então** a integração falha com o nome do arquivo, a pasta volta ao estado anterior e aparece "Tentar de novo".

### US-03 — Conferência final ao publicar (P1)
Como pessoa operadora, quero que a publicação seja recusada se houver conflito, para nunca abrir um PR que não dá para integrar.
- **Por que P1:** a base pode avançar entre a Regressão e o clique em Publicar.
- **Teste independente:** publicar com a base avançada, com e sem conflito.
- **Cenários de aceite:**
  1. **Dado** uma Regressão aprovada e a base avançada sem conflito, **quando** a pessoa publica, **então** a publicação segue sem nova Regressão.
  2. **Dado** uma Regressão aprovada e um conflito novo em 1 arquivo, **quando** a pessoa publica, **então** nenhuma sessão abre, a tela mostra o arquivo e oferece "Rodar a Regressão de novo".
  3. **Dado** o GitHub fora do ar, **quando** a pessoa publica, **então** a publicação é recusada com "Não foi possível conferir a base. Tente de novo.".
  4. **Dado** a automação em andamento e um conflito novo, **quando** ela tenta publicar, **então** ela roda a Regressão de novo, uma vez; se houver outro conflito, pausa com o motivo.

### US-04 — Avisos que não bloqueiam (P2)
Como pessoa operadora, quero saber de conflitos que o Flow Dev não corrige, para combinar a ordem dos merges.
- **Por que P2:** ainda não houve PRs simultâneos neste projeto.
- **Teste independente:** outro PR aberto altera a mesma linha do trabalho.
- **Cenários de aceite:**
  1. **Dado** o PR #90 aberto e em conflito com o trabalho em 1 arquivo, **quando** a pessoa publica, **então** a tela mostra o PR, o título e o arquivo, e a publicação segue.
  2. **Dado** um trabalho sem worktree em conflito com a base, **quando** a pessoa publica, **então** ela vê os arquivos, o clone não muda e a publicação segue.
  3. **Dado** que a lista de PRs não pôde ser lida, **quando** a pessoa publica, **então** a tela diz que os outros PRs não foram conferidos, e a publicação segue.

## 6. Requisitos funcionais

Início (US-01)
- **REQ-001**: QUANDO o Flow Dev cria a branch e a worktree de um trabalho, o sistema DEVE buscar a base no GitHub e partir do commit mais recente dela, se a base local estiver igual ou atrasada.
- **REQ-002**: SE a base local tem commits próprios, não existe no GitHub ou não pôde ser conferida, ENTÃO o sistema DEVE partir do commit local e abrir a sessão normalmente.
- **REQ-003**: SE a base local divergiu da do GitHub ou não pôde ser conferida, ENTÃO o sistema DEVE mostrar um aviso no trabalho.

Integração (US-02)
- **REQ-004**: QUANDO uma rodada da Regressão vai começar num trabalho com worktree, inclusive após correção ou nova tentativa, o sistema DEVE integrar a base antes da suíte e antes de registrar o código de referência da rodada.
- **REQ-005**: QUANDO a base entra sem conflito, o sistema DEVE integrá-la sem abrir sessão de IA.
- **REQ-006**: QUANDO há conflito, o sistema DEVE pedir a resolução à IA escolhida para corrigir a Regressão, sem esperar aprovação.
- **REQ-007**: O pedido DEVE instruir a IA a preservar a intenção dos dois lados, a perguntar na sessão quando uma escolha mudar regra de negócio ou descartar comportamento, e a não criar commits nem trocar de branch.
- **REQ-008**: ENQUANTO a IA espera uma resposta, o sistema DEVE manter a integração aberta e avisar a operadora como nas demais perguntas de sessão.
- **REQ-009**: QUANDO a sessão informa que terminou, o sistema DEVE conferir a resolução conforme BR-04 antes de iniciar a rodada.
- **REQ-010**: SE a conferência falha, a sessão termina sem concluir ou a operadora para o ciclo, ENTÃO o sistema DEVE devolver a pasta ao estado anterior à integração (BR-03).
- **REQ-011**: SE a integração falha, ENTÃO o sistema DEVE mostrar o motivo e oferecer "Tentar de novo" e "Parar", sem oferecer aceite.
- **REQ-012**: SE a base não pôde ser conferida antes da rodada, ENTÃO o sistema DEVE seguir com a suíte e mostrar que a base não foi conferida.
- **REQ-013**: O sistema DEVE mostrar, em cada rodada, a base integrada, os arquivos em conflito, a decisão e o motivo de cada um, e os outros arquivos que a IA alterou.

Publicação (US-03)
- **REQ-014**: QUANDO a operadora ou a automação publica um trabalho com worktree, o sistema DEVE conferir o código atual contra a base escolhida, buscada naquele momento, antes de abrir a sessão.
- **REQ-015**: SE há conflito, ENTÃO o sistema DEVE recusar a publicação, listar os arquivos e oferecer uma nova rodada da Regressão, mesmo que a Regressão tenha sido aceita.
- **REQ-016**: SE a base não pôde ser conferida, ENTÃO o sistema DEVE recusar a publicação e permitir tentar de novo.
- **REQ-017**: QUANDO a base avançou sem conflito, o sistema DEVE publicar sem exigir nova Regressão.
- **REQ-018**: SE a automação encontra conflito ao publicar, ENTÃO o sistema DEVE iniciar uma nova rodada da Regressão, dentro do limite atual de uma repetição, e depois pausar.

Avisos (US-04)
- **REQ-019**: QUANDO a base é integrada ou conferida, o sistema DEVE comparar o trabalho com os outros PRs abertos para a mesma base e mostrar número, título e arquivos dos que conflitam, sem bloquear.
- **REQ-020**: QUANDO o trabalho não usa worktree, o sistema DEVE conferir a base antes da Regressão e ao publicar, e só avisar.
- **REQ-021**: SE os outros PRs não puderam ser conferidos, ENTÃO o sistema DEVE dizer isso e seguir.

Registro (O-1, O-3)
- **REQ-022**: O sistema DEVE registrar cada integração e conferência com data, momento, base, resultado, arquivos e decisões.
- **REQ-023**: QUANDO o PR é aberto, o sistema DEVE registrar se ele abriu em conflito com a base e, nesse caso, mostrar o aviso na publicação.

## 7. Regras de negócio

- **BR-01 — Base do trabalho:** é a branch de origem registrada. SE a publicação foi recusada por conflito com outra base escolhida pela operadora, a próxima integração usa essa base.
- **BR-02 — Trabalho pendente:** o que estava sem commit continua sem commit, e commits existentes nunca são reescritos. Se a branch já tem commits próprios, a base entra por um commit de merge. Quando o conflito está nos próprios commits, as mudanças pendentes entram nesse mesmo commit, porque não dá para separá-las da resolução.
- **BR-03 — Restauração:** o estado anterior inclui arquivos alterados, novos e removidos. A tentativa descartada também fica guardada até o PR abrir.
- **BR-04 — Resolução válida:** todo arquivo em conflito tem decisão e motivo, nenhum contém marcas de conflito e a branch e seus commits não mudaram durante a sessão.
- **BR-05 — Decisões possíveis:** manter o trabalho, manter a base ou combinar os dois.
- **BR-06 — Atribuição a outro PR:** um arquivo em que esse PR já conflita com a base não conta como conflito com o trabalho.
- **BR-07 — Permissões:** as ações exigem ser a operadora do trabalho. A leitura segue o acesso ao repositório.

| Situação da Regressão | Texto | Ações |
|---|---|---|
| IA resolvendo | Resolvendo conflitos com a base | Parar, Abrir sessão |
| IA com pergunta | Esperando sua resposta | Responder, Parar |
| Integração falhou | Não foi possível integrar a base | Tentar de novo, Parar |

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | A base traz um arquivo com o nome de um arquivo local ignorado pelo git (ex.: `.env`) | A integração falha antes de mudar a pasta e cita o arquivo | O-4 |
| B-02 | Alguém altera a pasta entre o cálculo e a aplicação | O sistema recalcula uma vez; se mudar de novo, falha sem alterar nada | REQ-010 |
| B-03 | Conflito em arquivo binário, removido de um lado ou renomeado | Entra na lista e exige decisão, mesmo sem marcas de conflito | BR-04 |
| B-04 | O conflito está só em documentos | É resolvido do mesmo jeito, e a Regressão roda | REQ-006 |
| B-05 | A base avança de novo enquanto a IA resolve | A rodada usa a base do início; a publicação confere de novo | REQ-014 |
| B-06 | O serviço reinicia no meio da integração | A integração continua ou é desfeita; nunca fica pela metade sem indicação | REQ-010 |
| B-07 | Dois trabalhos do mesmo clone buscam a base juntos | A busca é repetida uma vez antes de contar como não conferida | REQ-012 |
| B-08 | "Publicar de novo" com o PR já aberto e a worktree mantida | Mesma conferência; nada é reescrito | BR-02 |
| B-09 | A operadora perde o trabalho durante a integração | O ciclo para, e a pasta é restaurada | REQ-010 |
| B-10 | Limite de uso atingido durante a resolução | Segue as regras atuais de pausa e troca de conta | — |

## 9. Comportamento que não muda

- O clone da operadora DEVE CONTINUAR sem ser alterado pelo Flow Dev nas atualizações da base.
- A publicação DEVE CONTINUAR exigindo Revisão e Regressão válidas; esses motivos aparecem antes da conferência de conflito.
- Uma Regressão aprovada DEVE CONTINUAR válida quando só a base avança no GitHub.
- A sessão de publicação DEVE CONTINUAR sem editar código e sem fazer merge, rebase ou force-push.
- A classificação de falhas, o limite de rodadas e a correção só com pedido da operadora DEVEM CONTINUAR como estão. Resolver conflito não conta como rodada nem como correção de quebra.
- Um trabalho retomado em outra máquina DEVE CONTINUAR partindo da branch dele no GitHub, não da base.

## 10. Requisitos não funcionais

- **NFR-01** (desempenho): calcular conflitos, sem contar a rede, DEVE levar até 2 s neste repositório. Medição de um cálculo isolado: 5 ms.
- **NFR-02** (desempenho): a busca da base DEVE desistir em 30 s, e a conferência dos outros PRs, em 10 s.
- **NFR-03** (segurança dos dados): nenhuma falha da integração DEVE apagar ou alterar trabalho sem commit nem arquivos ignorados pelo git.
- **NFR-04** (acessibilidade): estados também em texto, ações por teclado e foco visível, como nas outras abas.

## 11. Premissas e dependências

Escolhas minhas, ainda sem a sua confirmação:
- **PR-01:** quem resolve o conflito é o agente já escolhido em "quem corrige" na Regressão, sem campo novo.
- **PR-02:** com a base local divergente, a worktree nasce do commit local (REQ-002), para não deixar de fora commits que você ainda não enviou.
- **PR-03:** a conferência cobre os 20 PRs abertos atualizados mais recentemente.
- **PR-04:** arquivos que estavam na área de preparação do git voltam como mudanças pendentes comuns.
- **PR-05:** falha técnica da integração não aceita "seguir assim mesmo", porque você preferiu perguntar a publicar com conflito.

Dependência: git 2.38 ou mais novo na máquina que executa (aqui há 2.43). Com versão anterior, o resultado é "base não conferida".

---

# Parte 2 — Técnica (como)

## 12. Visão geral da solução

`GitBaseBranchUpdater`, que só avança por fast-forward, dá lugar a um integrador que usa `git merge-tree --write-tree`. Esse comando calcula o merge sem tocar na pasta. O estado da pasta, com arquivos novos, vira um commit temporário fora da branch, que serve de entrada do cálculo e de cópia de segurança. A sequência foi testada em repositórios temporários com trabalho pendente, conflito com restauração e branch com commits próprios.

```mermaid
stateDiagram-v2
  [*] --> integrar: rodada vai começar
  integrar --> regressao: sem conflito, base atual ou não conferida
  integrar --> resolvendo: com conflito
  resolvendo --> regressao: resolução conferida
  resolvendo --> falhou: conferência ou sessão falha (restaura)
  falhou --> integrar: tentar de novo
  resolvendo --> parada: parar (restaura)
```

## 13. Componentes e responsabilidades

`S` = `packages/api/src/application/services`, `I` = `packages/api/src/infra`, `W` = `apps/web/src/features/issues/assigned-work`.

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Integrador da base | Copiar o estado, calcular, aplicar, concluir e restaurar | porta em `application/worktrees/`, `I/worktrees/` | Novo; substitui `gitBaseBranchUpdater.ts` |
| Conferência de PRs | Listar PRs abertos e comparar cada um (BR-06) | gateway em `I/github/`, regra em `S/worktrees/` | Novo |
| `WorkCodeService` | Trocar `updatedFromBase` pela integração com resultado | `S/worktrees/workCodeService.ts` | Alterado |
| Criação da worktree | REQ-001 a 003 | `S/worktrees/sessionFolderService.ts`, `I/worktrees/worktreeGit.ts` | Alterado |
| Passo `integrate` | Papel, pedido, leitura da etapa, conferência e transições | `S/review/cycleProfiles/regression*.ts`, `S/review/regressionStep*.ts` | Alterado |
| Publicação | Conferir antes de abrir a sessão e ao abrir o PR | `S/publication/{publicationStartChecks,publicationFinisher}.ts` | Alterado |
| Automação | REQ-018 | `S/automation/automation{Publication,Regression}Decision.ts` | Alterado |
| Registro | DAO e tabela | `application/database/dao/`, `I/database/` | Novo |
| Telas | Integração por rodada, recusa e avisos | `W/components/{Regression,Publication}*`, modelos e textos | Alterado |

A integração antes da rodada é chamada hoje em três pontos: `regressionStepOpen`, `regressionStepTurn` (depois da correção) e `regressionStepActions` (nova tentativa). Os três passam a usar o mesmo caminho.

## 14. Modelo de dados

Migration `0079_base_integrations` e o respectivo rollback:

- `task_review_cycles.step_role` passa a aceitar `integrate`. O estado do ciclo é `executing`, e a sessão usa `execute_session_id` com a finalidade `regression_execute`, que já existe.
- Tabela nova `task_base_integrations`:

| Campo | Conteúdo |
|---|---|
| `id`, `task_id`, `created_at`, `finished_at` | `task_id` com exclusão em cascata |
| `cycle_id`, `round`, `publication_id` | nulos conforme o momento |
| `moment` | `start`, `regression`, `publication` ou `opened` |
| `base_branch`, `base_sha` | `base_sha` nulo quando não conferida |
| `result` | `current`, `integrated`, `resolving`, `resolved`, `failed`, `conflict`, `kept_local` ou `unavailable` |
| `files` (jsonb) | `{ path, decision, reason }[]`; decisão nula quando só detectado |
| `extra_files` (jsonb) | outros caminhos alterados pela IA |
| `pull_requests` (jsonb) | `{ number, title, files }[]`; nulo quando não conferidos |
| `backup_ref`, `merged_tree`, `failure` | dados para retomar, conferir e explicar |

Há no máximo um registro `resolving` por trabalho (índice único parcial). Trabalhos existentes ficam sem registro, e a tela não mostra nada para eles.

**Fora do banco:** `refs/flow-dev/integracao/<id>/{antes,tentativa}` no clone. Essas referências nunca são enviadas e são apagadas quando o PR abre ou a worktree é removida.

## 15. Interfaces e contratos

```ts
interface BaseIntegrator {
  check(input: BaseTarget): Promise<BaseCheck>;
  begin(input: BaseTarget & { id: string }): Promise<BaseCheck | { kind: "integrated"; baseSha: string } | { kind: "refused"; reason: string }>;
  complete(input: IntegrationRef): Promise<{ kind: "resolved"; extraFiles: string[] } | { kind: "invalid"; reason: string }>;
  restore(input: IntegrationRef): Promise<boolean>;
}
type BaseCheck =
  | { kind: "current" | "mergeable"; baseSha: string }
  | { kind: "conflict"; baseSha: string; files: string[] }
  | { kind: "unavailable"; reason: RemoteFailure };
```

`check` nunca altera a pasta e é o único método usado sem worktree. `begin` com conflito deixa os arquivos com as marcas na pasta.

**Documento de etapa** (`{pasta}/regressao/etapa.md`), papel `integrate`: `etapa: integrada` com `relatorio:`, ou `etapa: bloqueada` com `motivo:`, só para impedimento técnico. **Relatório:** `{pasta}/regressao/integracao-<id>.md`, com a tabela:

```markdown
## Conflitos
| Arquivo | Decisão | Motivo |
| src/a.ts | combinado | a base renomeou a função; o trabalho mudou o limite |
```

`Decisão` é `trabalho`, `base` ou `combinado`.

**Pedido à IA:** além de REQ-007, informa a base, os arquivos e a Issue; manda regenerar arquivos gerados e de lock pelo comando do projeto, em vez de juntá-los à mão; e lembra que migrations das duas partes precisam manter ordem e numeração válidas.

**tRPC:** `tasks.regression.get` ganha `rounds[].integration` e `cycle.integration` (a atual); `tasks.publication.get` ganha `baseCheck`; a leitura da pasta do trabalho ganha `baseStart`. Erros novos na publicação: `publication_base_conflict`, com os arquivos, e `publication_base_unavailable`.

**GitHub:** `GET /repos/{owner}/{repo}/pulls` com `state=open`, `base`, `sort=updated` e `per_page=20`, com a credencial de quem iniciou a ação. Os commits vêm de `refs/pull/<n>/head`.

## 16. Fluxos principais

**Integrar com conflito:**
1. O worker busca a base, guarda o estado em `antes`, calcula o merge e recusa se um arquivo ignorado seria sobrescrito (B-01).
2. Grava `resolving`, confere que a pasta não mudou (B-02) e só então aplica o resultado com as marcas. A branch ainda aponta para o commit antigo.
3. O ciclo vai a `executing`/`integrate`, e a sessão recebe o pedido.
4. Ao fim do turno, o worker lê a etapa e chama `complete`, que aplica BR-04 e move a branch conforme DEC-03.
5. O worker grava o código de referência e abre a rodada pelo caminho atual.

Se o serviço reiniciar, o registro `resolving` diz o que fazer: com sessão, continua; sem sessão, restaura e recomeça.

**Publicar:** depois de `requireAvailable` e antes de gravar a publicação, `check` compara a pasta com a base escolhida. Com conflito ou base não conferida, grava o registro e devolve o erro. A tela não fica presa ao resultado: cada clique em Publicar confere de novo, o que cobre a resolução manual.

**PR aberto:** antes de remover a worktree, o finalizador repete `check` e grava `opened`. Uma falha aqui não muda o resultado da publicação.

## 17. Decisões técnicas

### DEC-01 — Passo do ciclo da Regressão
- **Decisão:** a integração é um papel novo (`integrate`) no ciclo da Regressão.
- **Alternativas consideradas:** etapa própria com aba — mais um clique e mais um estado para a automação; resolver na sessão de publicação — o código mudaria depois da suíte; resolver dentro da sessão da Regressão — ela não pode alterar código, e a referência da rodada nasceria vencida.
- **Consequências:** sessão, perguntas, limite de uso e avisos são reaproveitados. Todo ponto que compara `stepRole === "execute"` precisa tratar `integrate`, inclusive a leitura da automação.

### DEC-02 — Calcular antes de tocar na pasta
- **Decisão:** `merge-tree` sobre um commit temporário do estado da pasta.
- **Alternativas consideradas:** `git merge` direto — recusa quando há mudança pendente no mesmo arquivo, que é o caso comum; `stash` — a pilha é compartilhada entre as worktrees do clone; commit provisório na branch — sobraria no histórico se algo falhasse.
- **Consequências:** o mesmo cálculo atende a integração, a publicação e os PRs. Exige git 2.38. A proteção de arquivos ignorados é nossa: no teste, o git sobrescreveu um deles sem avisar.

### DEC-03 — Mover a branch sem reescrever commits
- **Decisão:** sem commits próprios, a branch avança para a base e o trabalho segue pendente. Com commits próprios, entra um commit de merge com os dois pais, conforme BR-02.
- **Alternativas consideradas:** sempre criar commit de merge — sujaria o histórico do PR no caso comum; rebase — reescreve commits que podem já estar no GitHub.
- **Consequências:** a sessão de publicação continua dividindo os commits como hoje.

### DEC-04 — O servidor confere a resolução
- **Decisão:** o worker valida BR-04 e calcula sozinho os outros arquivos alterados.
- **Alternativas consideradas:** confiar na etapa gravada pela sessão — uma marca esquecida só apareceria na suíte, ou nem nela; aprovação humana — recusada pela operadora.
- **Consequências:** o relatório tem formato mínimo. A correção do conteúdo depende da suíte e da leitura da operadora.

## 18. Segurança, privacidade e permissões

As ações continuam passando por `WorkAuthorization.requireOperate`, e as leituras pelo acesso ao repositório. O git roda sem shell, com argumentos fixos, e caminhos do relatório só são aceitos se estiverem na lista calculada pelo Flow Dev. Títulos de PR são texto de terceiros: aparecem escapados na tela e não entram no pedido à IA. As cópias de segurança podem conter arquivos novos ainda não revisados e por isso ficam só no clone.

## 19. Observabilidade

Eventos `base_integration_started`, `base_integration_finished` e `base_check`, com trabalho, momento, resultado, quantidade de arquivos e duração, sem conteúdo. O objetivo O-1 é medido pelos registros `opened` com resultado `conflict`: a meta é zero.

## 20. Migração, rollout e reversão

1. Aplicar a 0079 e subir API, worker e web juntos. O `when` no journal precisa ser maior que `1795800000019`.
2. Regressões já aprovadas continuam válidas; a conferência ao publicar vale de imediato.
3. **Reversão:** parar o worker, restaurar as integrações em `resolving`, voltar o código e rodar o rollback, que encerra ciclos em `integrate` como parados, remove a tabela e restaura a restrição. Branches já integradas ficam como estão.
4. Atualizar `apps/web/PRODUCT.md` e registrar em `docs/specs/etapa-de-regressao/spec.md` que a DEC-05 deixa de ser só fast-forward.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A IA resolve de forma coerente, mas errada, e nenhum teste percebe | Média | Alto | REQ-007 (perguntar), decisão e motivo visíveis (REQ-013), suíte completa depois |
| Perda de trabalho sem commit | Baixa | Alto | Cópia `antes`, aplicação só após conferir, B-01, B-02 e V-03 |
| Um ponto trata `integrate` como correção de quebra | Média | Médio | Lista de DEC-01 e V-05 |
| A base avança nos minutos entre a conferência e o PR | Baixa | Baixo | Registro e aviso de REQ-023 |
| A IA pergunta demais e segura a automação | Média | Médio | Só perguntar nos casos de REQ-007; aviso imediato |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Base:** skill `software-testing`; Vitest em `packages/api` e `apps/web`; integração com Postgres descartável; Playwright com agente roteirizado e GitHub falso (skill `e2e-environment`).
- **Real:** git em repositórios temporários com um remoto local, arquivos, Postgres, autorização e regras do ciclo.
- **Dublê:** o agente, a API do GitHub e os canais de aviso. Relógio e IDs são controlados.
- **Jornada ponta a ponta:** uma, V-12.
- **Sem prova automática:** a qualidade da resolução feita por um modelo real e se ele pergunta na hora certa. Vale observar no seu teste manual.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-01, REQ-001–003, §9 (outra máquina) | worktree nasce atrasada; commit local não enviado fica de fora; base local é movida | git, Postgres | atrasada, igual, à frente, divergente, ausente no GitHub, sem rede; branch já no GitHub tem prioridade |
| V-02 | REQ-005, BR-02, B-04, B-08, NFR-01 | mudança pendente vira commit; commit próprio é reescrito; base não entra | git | pendente em outro arquivo e no mesmo arquivo; com commits próprios; conflito só em `.md`; tempo do cálculo |
| V-03 | REQ-010, BR-03, B-01–03, B-07, NFR-03 | perda de arquivo novo, removido ou ignorado; aplicação sobre pasta alterada | git | restaura alterado, novo e removido; ignorado colidindo; pasta muda no meio; binário e removido de um lado; busca concorrente |
| V-04 | REQ-009, BR-04–05 | resolução incompleta aceita | git e leitor do relatório | marca restante; arquivo sem decisão; decisão desconhecida; sessão criou commit; válida lista outros arquivos |
| V-05 | US-02 (cen. 1, 2, 4 e 5), REQ-004, REQ-006, REQ-008, REQ-011–012, B-05–06, B-09–10 | rodada começa sem integrar; ciclo preso; conflito conta como rodada | worker, Postgres e git; agente roteirizado | início, após correção e nova tentativa; pergunta e resposta; falha → tentar de novo; parar; perda do trabalho; reinício; limite de uso; sem rede |
| V-06 | REQ-007, §15 | pedido sem regra de perguntar ou permitindo commit; título de PR no pedido | função pública do pedido | instruções presentes; arquivos e base corretos |
| V-07 | US-03 (cen. 1–3), REQ-014–017, BR-01, §9 | PR aberto em conflito; Regressão exigida à toa; base trocada ignorada | serviço, Postgres e git | sem conflito; conflito com Regressão aprovada e aceita; sem rede; outra base → próxima integração a usa; resolução manual; ordem dos motivos |
| V-08 | US-03 (cen. 4), REQ-018 | automação pausa sem tentar ou repete sem fim | regras de decisão e Postgres | primeiro conflito → Regressão; segundo → pausa com motivo; espera durante a integração |
| V-09 | US-04, REQ-019–021, BR-06, NFR-02 | aviso bloqueia; conflito alheio atribuído ao trabalho; clone alterado | git e Postgres; API do GitHub dublê | PR em conflito; PR que já conflita com a base; o próprio PR ignorado; API lenta ou recusada; sem worktree |
| V-10 | REQ-022–023, §14, §20 | registro ausente; migration ou rollback que falha | Postgres e git | um registro por momento; PR aberto com e sem conflito; aplica sobre ciclos existentes; rollback com `integrate` gravado |
| V-11 | US-02 (cen. 3), REQ-013, BR-07, tabela do §7, NFR-04 | ação errada por estado; leitor vê ações; motivo oculto | componentes com API controlada | os três estados; arquivos e motivos; recusa com "Rodar a Regressão de novo"; avisos; leitor |
| V-12 | US-02 e US-03 ponta a ponta | partes não conectadas | UI, API, worker, banco e git; agente roteirizado | conflito → resolvido → Regressão aprovada → base avança com conflito → publicação recusada → nova rodada → publicada |

## 24. Definição de pronto

- Durante o trabalho: testes da feature, `typecheck` e `lint` dos pacotes alterados, conforme o `AGENTS.md`.
- `pnpm --dir apps/web e2e:prepare`, V-12 e os e2e atuais de Regressão, publicação e automação verdes, em um só comando.
- Na Regressão: `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration` e `pnpm --dir apps/web test` verdes.
- Os casos de `base-branch-updater.test.ts` que afirmam que nada muda com conflito ou commits próprios são substituídos por V-02 e V-05; os de fast-forward e de clone intacto permanecem.
- Documentos do §20, item 4, atualizados.

---

## Questões em aberto

Nenhuma. Decisões da operadora em 2026-12-29: tratar início, Regressão e publicação; a IA corrige sozinha e mostra; PRs abertos só com aviso; só a Regressão se repete; em dúvida, a IA pergunta na sessão; base que avança sem conflito não exige nova Regressão; sem worktree, só aviso; meta de nenhum PR aberto em conflito, sem painel.

## Sugestões fora do escopo

- Avisar quando a `main` local tiver commits não enviados: 4 dos 7 conflitos do histórico nasceram do `git pull` nessa situação, que esta entrega não cobre.
- Comparar também worktrees em andamento ainda sem PR: neste projeto elas se sobrepõem mais que os PRs.

## Histórico

- 2026-12-29 — Criação da spec.
