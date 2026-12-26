# Spec: Publicar o trabalho com commits e PR depois da Revisão

> **Status:** Em revisão · **Data:** 2026-11-26 · **Nível:** L3 spec-first · **Origem:** Issue #20 (rota Tech Spec, complexidade Média)
> **Contexto lido:**
> - **Skill:** `packages/api/resources/pull-request/flow-pull-request/SKILL.md`.
> - **Legado:** migration `0034_pull_request_action.sql` e os commits `28fac4e` e `6ef42fc` (publicação da era Compozy, removida em `a7f359e`).
> - **Revisão:** `0053_review_cycles.sql`, `application/services/review/*` (em especial `reviewStepTurn.ts`, `reviewCycleFinisher.ts`, `reviewStageReader.ts`) e `infra/sessionWorkerComposition.ts`.
> - **Sessões:** `sessionLauncher.ts`, `sessionPurpose.ts`, `sessionPurposeKind.ts`, `terminalPromptCopy.ts`, `terminalSessionStatus.ts`, `application/terminal/sessionContext.ts`, `infra/terminal/fileSessionContextBuilder.ts`, `flowDevSkillsDir.ts`.
> - **Worktree (Issue #7):** `sessionFolderService.ts`, `worktreeRules.ts`, `infra/worktrees/*`, `0056_worktree_choices.sql`.
> - **Tela:** `assigned-work/components/OperatorStages.tsx`, `stageTabs.ts`, `reviewCopy.ts`, `ReviewCycleStatus.tsx`.
> - **Testes e produto:** `apps/web/e2e/worktree-choice.spec.ts`, `apps/web/PRODUCT.md`, `.claude/skills/software-testing/references/escolha-e-desenho.md`.

## Resumo para revisão

- **O que muda:**
  - O trabalho ganha a etapa **Publicação**. Ela é liberada em qualquer rota somente quando o último ciclo de Revisão termina Aprovada ou com ressalvas aceitas.
  - A pessoa operadora escolhe agente, modelo e esforço e confere a branch base. Ao clicar em **Publicar**, o Flow Dev abre uma sessão que roda a skill `flow-pull-request`: commits, push e PR.
  - A tela mostra o link do PR e marca o trabalho como **Publicado**, ou mostra o motivo do bloqueio e oferece **Tentar de novo**.
  - Depois de Publicado, **Remover worktree** apaga a pasta e a branch local e encerra o trabalho local.
- **Por quê:** depois da Revisão, publicar hoje é feito à mão, fora do Flow Dev. A skill de publicação existe, mas nada a chama.
- **Decisões principais:**
  - **DEC-01:** a publicação é uma sessão de agente com finalidade própria, conduzida pelo serviço de sessões, como o ciclo de revisão.
  - **DEC-02:** tabela nova `task_publications`; a tabela legada `task_execution_actions` não é usada.
  - **DEC-03:** o resultado chega num relatório por publicação, em `.flow-spec/publicacao/<id>.md`. O Flow Dev guarda o conteúdo e apaga o arquivo.
  - **DEC-04:** a branch de origem fica registrada no git config da branch (`flowbase`) quando o Flow Dev cria `flow/issue-<N>`.
  - **DEC-05:** a remoção do worktree é marcada na escolha de worktree, e a resolução de pasta das sessões passa a recusar trabalhos encerrados.
- **Riscos principais:**
  - Fora do modo bypass, o push e o `gh` pedem permissão ou esbarram no sandbox do Codex. Mitigação: o motivo aparece como bloqueio e há Tentar de novo.
  - Sem worktree, a troca de branch acontece na pasta compartilhada. Mitigação: o Flow Dev recusa se houver sessão ativa na pasta (REQ-012).
  - A IA pode informar a URL de outro repositório. Mitigação: só vale URL de PR do repositório do projeto (REQ-016).
- **Como vamos verificar:**
  - testes rápidos das regras (elegibilidade, referência, parser do relatório, branch base);
  - git real em repositórios temporários (criação de branch, remoção);
  - início e passo do serviço com Postgres real e runtime roteirizado;
  - componentes da etapa;
  - um e2e: revisão aprovada → publicar → PR aberto → remover worktree.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

Um trabalho de rota PRD ou Tech Spec passa por Planejamento, Spec, Tarefas e Revisão. O ciclo de revisão termina Aprovada, com Ressalvas aceitas, Parada ou com falha. Um trabalho de rota Execução direta, planejada ou trocada pela sessão (Issue #14), tem só a sessão direta. Nas duas rotas o trabalho fica pronto na pasta do trabalho: no worktree `flow/issue-<N>` ou na pasta configurada (Issue #7). Daí em diante não há caminho no Flow Dev. Os prompts das sessões dizem "Não faça commit, push nem PR sem eu pedir", e a operadora publica à mão.

A skill `flow-pull-request` descreve a publicação: commits Conventional Commits com escopo, push da branch e um PR, com resultado `OPENED` (com URL) ou `BLOCKED` (com motivo). Ela foi escrita para o fluxo antigo, removido junto com o Compozy, e hoje nenhum código a usa. A Issue #7 adiou a remoção do worktree para depois desta feature.

## 2. Usuários e papéis

- **Pessoa operadora** (tem a posse do trabalho): publica, tenta de novo, publica de novo e remove o worktree. Responde perguntas e permissões da sessão de publicação.
- **Membro com leitura do projeto:** vê a etapa, o estado, o link do PR e o motivo do bloqueio, sem ações.

## 3. Objetivos

- Publicar com um clique o trabalho aceito, sem sair do Flow Dev.
- Ver o resultado na tela: o link do PR ou o motivo, que diz o que fazer.
- Levar novos commits ao mesmo PR enquanto o trabalho local existir.
- Encerrar o trabalho local removendo o worktree, sem perder nada que não esteja no origin.

## 4. Fora de escopo

- **Merge, revisão do PR ou acompanhamento do estado do PR no GitHub:** o Flow Dev só abre ou atualiza o PR.
- **Publicar depois de revisão Parada, com falha ou sem revisão:** decisão da operadora; nesses casos, inicia-se um novo ciclo.
- **Escrita no GitHub pela API do Flow Dev:** quem publica é a sessão, com o `git` e o `gh` já autenticados na máquina.
- **Remover pasta ou branch no modo sem worktree:** a pasta configurada continua na branch `flow/issue-<N>` e fica com a operadora.
- **Marca Publicado nas listas de trabalhos:** a marca vale na tela do trabalho (ver Sugestões).
- **Mudar a régua da skill:** os limites dela (não editar código, não fazer force-push, não incluir credenciais) continuam valendo.

## 5. Histórias de usuário

### US-01 — Publicar depois da Revisão aprovada (P1)
Como pessoa operadora, quero publicar o trabalho aprovado na revisão, para ter commits e PR sem fazer isso à mão.
- **Por que P1:** é o pedido da Issue.
- **Teste independente:** com o último ciclo Aprovada, Publicar abre a sessão e um relatório `OPENED` mostra o link.
- **Cenários de aceite:**
  1. **Dado** o trabalho da Issue #42 com worktree, o último ciclo Aprovada e nenhuma sessão trabalhando, **quando** a operadora abre a Publicação, **então** vê a branch `flow/issue-42`, a base preenchida (por exemplo `development`), "Fecha a Issue #42", o agente Claude Code · Opus · Máximo e **Publicar** habilitado.
  2. **Dado** esse estado, **quando** ela clica em Publicar, **então** a etapa fica "Publicando…" com o link para a conversa, e a sessão abre no worktree.
  3. **Dado** que a sessão gravou `status: OPENED` com `url: https://github.com/acme/app/pull/57`, **então** a etapa mostra "Publicado", o link do PR #57 e os commits, e a sessão é encerrada.
  4. **Dado** o último ciclo Parada (ou Falhou, ou em andamento), **então** Publicar fica desabilitado com "Publique depois de uma revisão aprovada".

### US-02 — Exigir revisão aprovada antes de publicar na rota direta (P1)
Como pessoa operadora, quero que a publicação da rota direta dependa da revisão aprovada, para publicar somente trabalho revisado. Esta regra compartilha o requisito RN-08 da [spec da revisão na execução direta](../revisao-na-execucao-direta/spec.md); a task 06 dessa spec registra a propriedade do gate.
- **Por que P1:** a revisão é o gate de qualidade comum a todas as rotas.
- **Teste independente:** sem ciclo aprovado, uma sessão direta que concluiu um turno continua bloqueada para publicação.
- **Cenários de aceite:**
  1. **Dado** um trabalho direto cuja sessão concluiu um turno, mas sem ciclo de revisão aprovado, **então** Publicar fica desabilitado com "Publique depois de uma revisão aprovada".
  2. **Dado** esse trabalho com o último ciclo Aprovada, **então** Publicar fica habilitado.
  3. **Dado** esse trabalho com o último ciclo com Ressalvas, **então** Publicar fica desabilitado até as ressalvas serem aceitas; depois, Publicar fica habilitado.
  4. **Dado** um ciclo antigo Aprovada seguido por um novo ciclo em andamento, parado ou com falha, **então** Publicar fica desabilitado com "Publique depois de uma revisão aprovada".

### US-03 — Ver o bloqueio e tentar de novo (P1)
Como pessoa operadora, quero ver por que a publicação não terminou e tentar de novo, para resolver e seguir.
- **Por que P1:** push, autenticação do `gh` e hooks falham com frequência.
- **Teste independente:** um relatório `BLOCKED` mostra o motivo e libera Tentar de novo.
- **Cenários de aceite:**
  1. **Dado** o relatório `status: BLOCKED` com `reason: gh auth status falhou; rode gh auth login` e um commit criado, **então** a etapa mostra "Não publicado", o motivo, o commit e **Tentar de novo**.
  2. **Dado** que a sessão terminou o turno sem gravar relatório, **então** a etapa mostra "Não publicado" com "A sessão terminou sem relatório de publicação".
  3. **Dado** "Não publicado", **quando** a operadora clica em Tentar de novo, **então** uma nova publicação começa com os mesmos campos, ainda editáveis.

### US-04 — Publicar sem worktree (P2)
Como pessoa operadora de um trabalho sem worktree, quero que o Flow Dev crie a branch da Issue antes de publicar, para não publicar a branch errada.
- **Por que P2:** os trabalhos antigos são todos sem worktree, mas o caminho principal é o worktree.
- **Teste independente:** com a pasta configurada em `main`, Publicar cria `flow/issue-<N>` levando as mudanças e publica essa branch.
- **Cenários de aceite:**
  1. **Dado** a pasta configurada em `feature/x`, com mudanças não commitadas, e o trabalho da Issue #42 sem worktree, **quando** a operadora abre a Publicação, **então** vê "Será criada a branch flow/issue-42 a partir de feature/x" e a base preenchida com `feature/x`.
  2. **Dado** esse estado, **quando** ela publica, **então** a pasta passa para `flow/issue-42` com as mesmas mudanças, e a sessão abre nela.
  3. **Dado** outra sessão ativa na pasta configurada, de qualquer trabalho, **então** Publicar é recusado com "Há uma sessão ativa nesta pasta; encerre-a antes de publicar".

### US-05 — Publicar de novo (P2)
Como pessoa operadora, quero levar ao mesmo PR o que mudou depois da publicação, para atender ajustes sem abrir outro PR.
- **Teste independente:** depois de Publicado, uma nova revisão aprovada libera "Publicar de novo".
- **Cenários de aceite:**
  1. **Dado** Publicado e o último ciclo ainda Aprovada, **então** a etapa mostra o link e **Publicar de novo**.
  2. **Dado** Publicado e um novo ciclo de revisão em andamento, **então** Publicar de novo fica desabilitado com "Publique depois de uma revisão aprovada", e o link continua visível.

### US-06 — Remover o worktree e encerrar o trabalho local (P2)
Como pessoa operadora, quero remover o worktree depois de publicar, para não acumular pastas e branches.
- **Teste independente:** com Publicado e o worktree limpo, Remover apaga a pasta e a branch local.
- **Cenários de aceite:**
  1. **Dado** Publicado, worktree sem mudanças pendentes e sem commits fora do origin, nenhuma sessão aberta, **quando** a operadora confirma Remover worktree, **então** a pasta e a branch local `flow/issue-42` deixam de existir e a etapa mostra "Worktree removido" com o link do PR.
  2. **Dado** o worktree com um arquivo não commitado, **então** Remover fica desabilitado com "Há mudanças não commitadas no worktree".
  3. **Dado** o worktree removido, **então** Publicar de novo, Iniciar revisão e a abertura de sessões não aparecem, e uma chamada direta é recusada com "O trabalho local foi encerrado".

## 6. Requisitos funcionais

**Elegibilidade (US-01, US-02, US-05)**
- **REQ-001** (US-01): QUANDO a rota efetiva for PRD ou Tech Spec, o sistema DEVE liberar a publicação só se o último ciclo de revisão do trabalho estiver Aprovada ou Ressalvas aceitas.
- **REQ-002** (US-02): QUANDO a rota efetiva for Execução direta, o sistema DEVE liberar a publicação somente se o último ciclo de revisão do trabalho estiver Aprovada ou Ressalvas aceitas, mesmo que uma sessão direta tenha concluído um turno.
- **REQ-003** (US-01, US-02): ENQUANTO houver sessão do trabalho abrindo, rodando ou sem confirmação, uma publicação em andamento ou o trabalho local encerrado, o sistema DEVE manter a publicação indisponível, com o motivo.
- **REQ-004** (US-01, US-02): O sistema DEVE mostrar a cada visita o motivo de indisponibilidade de maior prioridade, nesta ordem: trabalho encerrado, publicação em andamento, sessão trabalhando, falta de revisão aprovada.

**Início (US-01, US-04)**
- **REQ-005** (US-01): A tela DEVE trazer a branch a publicar, a base, a referência à Issue e a escolha de agente, modelo e esforço. A escolha vem da última publicação do trabalho ou, na primeira vez, de Claude Code · Opus · Máximo.
- **REQ-006** (US-01): A base DEVE vir preenchida com a branch de origem registrada para `flow/issue-<N>`. Sem registro, vem a branch padrão do origin. A operadora pode editá-la.
- **REQ-007** (US-01): SE a base estiver vazia, não for um nome de branch válido no git ou for igual à branch publicada, ENTÃO o sistema DEVE recusar o início com a mensagem do campo.
- **REQ-008** (US-01): A referência DEVE ser "Refs #N" quando o último ciclo foi parcial, e "Closes #N" nos demais casos, incluindo a rota direta. A tela mostra "Fecha a Issue #N" ou "Mantém a Issue #N aberta".
- **REQ-009** (US-01): QUANDO a operadora publicar, o sistema DEVE registrar a publicação, abrir uma sessão na pasta do trabalho com o prompt da skill de publicação e mostrar "Publicando…" com o link para a conversa.
- **REQ-010** (US-01): SE duas solicitações de publicação chegarem para o mesmo trabalho, ENTÃO o sistema DEVE aceitar só uma. A mesma chave de pedido devolve a publicação já criada.
- **REQ-011** (US-04): QUANDO o trabalho for sem worktree e a pasta configurada não estiver em `flow/issue-<N>`, o sistema DEVE criar essa branch a partir do HEAD atual, levando as mudanças não commitadas, registrar a branch anterior como origem e então abrir a sessão.
- **REQ-012** (US-04): SE, sem worktree, houver sessão ativa de qualquer trabalho na pasta configurada, ou se `flow/issue-<N>` já existir sem estar em uso na pasta, ENTÃO o sistema DEVE recusar o início com o motivo, sem trocar de branch.
- **REQ-013** (US-01): QUANDO o Flow Dev criar `flow/issue-<N>` para um worktree, DEVE registrar como origem a branch em que a pasta configurada estava.

**Resultado (US-01, US-03)**
- **REQ-014** (US-01): QUANDO a sessão de publicação concluir um turno, o sistema DEVE ler o relatório daquela publicação, registrar o resultado, guardar o conteúdo, apagar o arquivo e encerrar a sessão.
- **REQ-015** (US-01): QUANDO o relatório disser `OPENED` com URL válida, o sistema DEVE marcar a publicação como aberta e o trabalho como Publicado, mostrando o link e os commits listados.
- **REQ-016** (US-01): SE a URL não for de um PR do repositório do projeto (`https://github.com/<dono>/<repo>/pull/<número>`), ENTÃO o sistema DEVE registrar a publicação como bloqueada com "O relatório trouxe um link de PR inválido".
- **REQ-017** (US-03): QUANDO o relatório disser `BLOCKED`, o sistema DEVE registrar a publicação como bloqueada, com o motivo do relatório e os commits listados.
- **REQ-018** (US-03): SE o turno terminar sem relatório, com relatório fora do formato, ou se a sessão for encerrada ou falhar antes dele, ENTÃO o sistema DEVE registrar a publicação como bloqueada, com o motivo correspondente (§7.3).
- **REQ-019** (US-03): ENQUANTO a última publicação estiver bloqueada e REQ-003 não se aplicar, o sistema DEVE oferecer Tentar de novo, que inicia uma nova publicação pelo mesmo caminho de REQ-009.
- **REQ-020** (US-05): ENQUANTO o trabalho estiver Publicado, a elegibilidade de REQ-001 a REQ-003 for atendida e o trabalho local não estiver encerrado, o sistema DEVE oferecer Publicar de novo.
- **REQ-021** (US-01): ENQUANTO a publicação estiver em andamento, a etapa DEVE se atualizar sozinha, a cada 3 s, até o resultado.

**Remoção do worktree (US-06)**
- **REQ-022** (US-06): O sistema DEVE oferecer Remover worktree só para trabalho com worktree, cuja última publicação esteja aberta, que não tenha publicação em andamento, ciclo de revisão ativo nem sessão não encerrada.
- **REQ-023** (US-06): SE o worktree tiver mudanças não commitadas, commits que não estão no origin ou nenhuma branch remota correspondente, ENTÃO o sistema DEVE recusar a remoção com o motivo, sem apagar nada.
- **REQ-024** (US-06): QUANDO a operadora confirmar a remoção, o sistema DEVE apagar a pasta do worktree e a branch local `flow/issue-<N>`, sem forçar, e registrar quem removeu e quando.
- **REQ-025** (US-06): ENQUANTO o worktree estiver removido, o sistema DEVE recusar novas sessões, ciclos de revisão e publicações do trabalho com "O trabalho local foi encerrado", e a tela DEVE esconder essas ações.
- **REQ-026** (US-06): SE a pasta for apagada e a branch não, ENTÃO o sistema DEVE registrar a remoção e mostrar "Worktree removido; a branch flow/issue-<N> não pôde ser apagada" com o motivo do git.

**Permissões (todas)**
- **REQ-027**: SE quem pede publicar, tentar de novo ou remover não for a pessoa operadora com a posse do trabalho, ENTÃO o sistema DEVE recusar sem efeito. Membros com leitura veem a etapa sem ações.

## 7. Regras de negócio

### 7.1 Estados da publicação

| Estado | Mostra | Ações (operadora) | Sai para |
|---|---|---|---|
| (sem publicação) | campos e motivo, se houver | Publicar | Publicando |
| Publicando | "Publicando…", link da conversa | nenhuma (a sessão pode ser encerrada na Execução) | Publicado · Não publicado |
| Publicado | link do PR, commits, arquivos deixados de fora | Publicar de novo · Remover worktree | Publicando · Worktree removido |
| Não publicado | motivo, commits já criados | Tentar de novo | Publicando |
| Worktree removido | link do PR, quem removeu e quando | nenhuma | — |

O trabalho fica **Publicado** desde a primeira publicação aberta. Uma tentativa bloqueada depois disso mostra o bloqueio, mas o link do último PR aberto continua visível.

### 7.2 Aba e estado da etapa

A aba **Publicação** aparece depois de Revisão em todas as rotas quando a publicação está liberada ou já existe alguma publicação. O estado da aba é:
- **Aguardando você:** liberada e sem publicação, ou Não publicado;
- **Em andamento:** Publicando;
- **Concluída:** Publicado ou Worktree removido.

### 7.3 Motivos que o Flow Dev escreve

| Situação | Motivo |
|---|---|
| turno concluído sem relatório | A sessão terminou sem relatório de publicação. |
| relatório sem `status` válido, ou `BLOCKED` sem `reason` | O relatório de publicação veio fora do formato. |
| `OPENED` sem URL ou com URL de outro repositório | O relatório trouxe um link de PR inválido. |
| sessão encerrada ou interrompida antes do relatório | A sessão foi encerrada antes de publicar. |
| sessão não abriu | Não foi possível abrir a sessão de publicação: <motivo do lançamento>. |

### 7.4 Limites

- Base: 1 a 255 caracteres, validada por `git check-ref-format --branch`.
- Relatório guardado: até 16 KB. O que passar disso é cortado com marcador.
- Motivo exibido: até 500 caracteres.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Worktree sumiu antes de publicar | A resolução de pasta recria a pasta a partir da branch (Issue #7) e a sessão abre nela | REQ-009 |
| B-02 | Sem worktree, pasta em HEAD destacado | Cria `flow/issue-<N>` a partir do commit; base preenchida com a branch padrão | REQ-006, REQ-011 |
| B-03 | Sem worktree, pasta já em `flow/issue-<N>` (publicar de novo) | Não cria nada e mantém a origem já registrada | REQ-011 |
| B-04 | Relatório antigo de outra publicação na pasta | Ignorado: o caminho leva o ID da publicação | REQ-014 |
| B-05 | A sessão faz uma pergunta (arquivo que parece credencial) | A publicação continua Publicando até a resposta; a pergunta aparece na conversa | REQ-003 |
| B-06 | A operadora perde a posse durante Publicando | A publicação segue até o resultado; as ações ficam com quem tiver a posse | REQ-027 |
| B-07 | Serviço de sessões reinicia durante Publicando | No próximo passo, o turno é tratado pelas regras de REQ-014 e REQ-018 | REQ-018 |
| B-08 | Branch remota apagada depois de Publicado | Remover worktree recusa com "A branch não está no origin" | REQ-023 |
| B-09 | `OPENED` com PR que já existia | Tratado como Publicado com o link informado | REQ-015 |

## 9. Comportamento que não muda

- QUANDO uma sessão de rota, tarefas, plano ou revisão abrir, o prompt DEVE CONTINUAR A dizer "Não faça commit, push nem PR sem eu pedir". Só a sessão de publicação faz commit, push e PR.
- QUANDO o ciclo de revisão terminar, DEVE CONTINUAR A não escrever no GitHub. A publicação só começa com o clique da operadora.
- QUANDO o trabalho não tiver publicação, a escolha de worktree DEVE CONTINUAR A seguir as regras da Issue #7: fixa depois da primeira sessão, e pasta ou branch sumidas são recriadas.
- QUANDO a pessoa só tiver leitura, DEVE CONTINUAR A ver as etapas sem ações.
- As abas Planejamento, Spec, Tarefas, Revisão e Execução no terminal DEVEM CONTINUAR com os mesmos estados e a mesma ordem. Publicação entra só no fim.

**Exceção (2026-12-26, [automação do fluxo até a PR](../automacao-do-fluxo-ate-a-pr/spec.md)):** quando a publicação foi aberta pela automação, o Flow Dev mantém a worktree e a branch local depois da PR, inclusive depois de "Publicar de novo". Elas só saem quando a operadora usa "Remover worktree". Nas publicações manuais nada muda.

## 10. Requisitos não funcionais

- **NFR-01** (segurança): nenhum token passa pelo Flow Dev. A sessão usa o `git` e o `gh` da máquina, e o relatório guardado não contém credenciais (a skill proíbe). O Flow Dev não grava em log o conteúdo do relatório.
- **NFR-02** (integridade): a remoção nunca usa `--force` nem `git branch -D`. Se o git recusar, nada mais é apagado.
- **NFR-03** (resposta): o início devolve a publicação em até 2 s, sem contar a criação de branch nem a abertura do worktree. O resultado aparece na tela até 3 s depois de o relatório ser lido.
- **NFR-04** (acessibilidade): o estado da etapa fica numa região `aria-live="polite"`, e os botões desabilitados mostram o motivo em texto visível, não só em tooltip.

## 11. Premissas e dependências

- A máquina tem `git` e `gh` autenticados para o repositório do projeto. Sem isso, a skill termina `BLOCKED` com o motivo.
- A skill `flow-pull-request` passa a ser distribuída com as outras skills das sessões (§12). O texto dela não muda além do necessário para o caminho do relatório.
- A rota efetiva e o último ciclo de revisão vêm das Issues #14 e #9.
- Trabalhos com worktree criados antes desta feature não têm origem registrada. A base vem com a branch padrão, e a operadora pode trocar.
- Sem worktree, a pasta configurada fica em `flow/issue-<N>` depois da publicação. Voltar para outra branch é com a operadora.
- Migration **0059**. A 0058 está reservada pela Issue #11 (`Flow_Dev-worktrees/issue-11`). Confira de novo no merge.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

A publicação segue o padrão do ciclo de revisão:
- **API (início):** um controller valida a posse e a elegibilidade. Sem worktree, prepara a branch. Depois registra a publicação e abre uma sessão com a finalidade `publish` pelo `SessionLauncher`. A pasta vem do `SessionFolderService` e o prompt do novo `publicationPrompt`.
- **Serviço de sessões (resultado):** um `PublicationStep`, registrado ao lado do passo de revisão em `sessionWorkerComposition.ts`, procura publicações em andamento do host. Quando a sessão conclui um turno ou acaba, ele lê `.flow-spec/publicacao/<id>.md`, aplica as regras de §7.3, grava o resultado, apaga o arquivo e pede o encerramento da sessão, como o `ReviewCycleFinisher`.
- **Remoção:** é síncrona na API, como a criação do worktree hoje. O `WorktreeManager` ganha `removal` (checagens) e `remove`.

A skill sai de `packages/api/resources/pull-request/` (resto do bundle do Compozy) e passa a `.claude/skills/flow-pull-request/`, com o espelho em `.agents/skills/`, e entra em `FLOW_DEV_SKILLS`. A pasta `resources/pull-request` é apagada.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `publication` router + schemas | `get`, `start` (REQ-005 a REQ-010, REQ-019, REQ-020) | `routers/publication.ts`, `schemas/publication.ts` | Novo |
| `PublicationController` | posse, chave de pedido, tradução de erros | `controllers/` | Novo |
| `PublicationService` | elegibilidade, defaults, preparação da branch, lançamento | `application/services/publication/` | Novo |
| `publicationRules` | REQ-001 a REQ-004, REQ-008, validação da base, estado da aba | `application/services/publication/` | Novo |
| `publicationReport` | parser do relatório e §7.3, validação da URL (REQ-016) | `application/services/publication/` | Novo |
| `publicationPrompt` | prompt da skill: Issue, pasta, branch, base, referência, caminho do relatório | `application/services/publication/` | Novo |
| `PublicationStep` | REQ-014 a REQ-018 no serviço de sessões | `application/services/publication/`, `infra/sessionWorkerComposition.ts` | Novo / Alterado |
| `PublicationDao` (+ Drizzle) | gravação, leitura, transição condicionada | `application/database/dao/`, `infra/database/dao/publication/` | Novo |
| `CheckoutBranchPreparer` | REQ-011, REQ-012, registro de `flowbase` | `infra/worktrees/` (porta em `application/worktrees/`) | Novo |
| `GitWorktreeManager` | `flowbase` ao criar (REQ-013); `removal` e `remove` (REQ-023, REQ-024, REQ-026) | `infra/worktrees/` | Alterado |
| `WorktreeChoiceService` + router | `worktree.remove` (REQ-022 a REQ-026) | `application/services/worktrees/`, `routers/worktree.ts` | Alterado |
| `SessionFolderService.resolve` | recusa trabalho encerrado (REQ-025) | `application/services/worktrees/` | Alterado |
| finalidade `publish` | `SESSION_PURPOSES`, `OpenPurpose`, check da tabela | `application/terminal/`, migration | Alterado |
| `FLOW_DEV_SKILLS` | inclui `flow-pull-request` | `application/terminal/sessionContext.ts` | Alterado |
| Etapa Publicação | aba, formulário, estados, remoção, polling | `apps/web/src/features/issues/assigned-work/` (`PublicationStage.tsx`, `usePublicationTab.tsx`, `publicationModel.ts`, `publicationCopy.ts`, `publicationClient.ts`) | Novo |
| `OperatorStages` / `stageTabs` | inclui a aba Publicação no fim | `assigned-work/` | Alterado |

## 14. Modelo de dados

Migration **0059** (com rollback):

- **`task_publications`** (nova):
  - `id`, `task_id` (FK cascade), `project_id` (FK restrict), `host_id`, `started_by` (FK users), `request_key` (unique com `started_by`);
  - `session_id` (FK `task_terminal_sessions`, set null), `agent` (`claude|codex`), `model` e `effort` (1–64);
  - `branch`, `base_branch` (1–255), `issue_reference` (`closes|refs`);
  - `state` (`publishing|opened|blocked`), `pr_url`, `reason` (≤ 500), `report` (texto ≤ 16 KB);
  - `started_at`, `finished_at`, `revision` (para transição condicionada).
  - **Índices:** único parcial em `(task_id)` WHERE `state = 'publishing'` (REQ-010) e em `(host_id, state)` para o passo.
- **`task_terminal_sessions`:** o check de `purpose` ganha `publish`.
- **`task_worktree_choices`:** ganha `removed_at` e `removed_by` (FK users, set null). Nulos para as linhas existentes, sem backfill.
- **Fora do banco:** git config `branch.flow/issue-<N>.flowbase` = branch de origem (DEC-04).
- A tabela legada `task_execution_actions` e o kind `open_pull_request` continuam como estão (DEC-02).

## 15. Interfaces e contratos

```ts
type PublicationBlockReason = "work_closed" | "publishing" | "session_busy" | "review_not_approved" | "no_issue";
type PublicationView = {
  id: string; state: "publishing" | "opened" | "blocked";
  branch: string; baseBranch: string; reference: "closes" | "refs"; choice: AgentChoice;
  sessionId: string | null; prUrl: string | null; reason: string | null;
  commits: string[]; leftOut: string[]; startedAt: string; finishedAt: string | null;
};
type PublicationStage = {
  available: boolean; blockReason: PublicationBlockReason | null;
  defaults: { branch: string; baseBranch: string; createsBranchFrom: string | null; reference: "closes" | "refs"; choice: AgentChoice };
  latest: PublicationView | null; lastOpenedUrl: string | null;
  worktree: { removable: boolean; removeBlockReason: string | null; removedAt: string | null; removedBy: string | null } | null;
};
// publication.get({ taskId }) -> PublicationStage (operadora ou leitura)
// publication.start({ taskId, requestKey, baseBranch, choice }) -> PublicationView
//   erros: FORBIDDEN, PRECONDITION_FAILED (blockReason), BAD_REQUEST (base inválida), CONFLICT (sessão na pasta, branch existente)
// worktree.remove({ taskId, requestKey }) -> PublicationStage
//   erros: FORBIDDEN, PRECONDITION_FAILED (motivo de REQ-022/REQ-023)
```

**Prompt** (`publicationPrompt`), em linhas:
- `/flow-dev:flow-pull-request Publique o trabalho da Issue #<N>.`
- título e corpo do snapshot da Issue, com o mesmo corte do prompt de rota;
- `Pasta: <caminho>`, `Branch: flow/issue-<N>` e `Base do PR: <base>` (sem cair na padrão, porque a base já foi decidida);
- `Referência: Closes #<N>` ou `Refs #<N>`. Com `Refs`, acrescenta "A revisão foi parcial";
- `Relatório: .flow-spec/publicacao/<id>.md`.

**Relatório:** formato da Fase 6 da skill. As linhas `status:`, `url:` e `reason:`, e as seções `## Commits` e `## Left out`, com um item por linha.

## 16. Fluxos principais

**Publicar**
1. A tela chama `publication.start`.
2. O controller confere a posse (REQ-027) e o `PublicationService` recalcula a elegibilidade (REQ-001 a REQ-004) e valida a base (REQ-007).
3. Sem worktree, o `CheckoutBranchPreparer` confere as sessões ativas na pasta e a branch existente (REQ-012). Se precisar, roda `git switch -c flow/issue-<N>` e grava o `flowbase` (REQ-011).
4. Numa transação: insere a publicação `publishing` (o índice parcial garante REQ-010).
5. `SessionLauncher` com finalidade `publish`, pasta do `SessionFolderService` e prompt. Se o lançamento falhar, a publicação vai a `blocked` com o motivo de §7.3.
6. Grava `session_id` e devolve a view.

**Resultado (serviço de sessões, a cada passo)**
1. Lista as publicações `publishing` do host.
2. Para cada uma, olha a sessão: se ainda está trabalhando ou perguntando, segue. Se concluiu um turno, ou acabou, ou falhou ao abrir, lê o relatório.
3. Interpreta com `publicationReport` (REQ-015 a REQ-018) e faz a transição condicionada por `revision`.
4. Apaga o arquivo do relatório e pede o fim da sessão. Grava um log `publication_finished`.

**Remover worktree**
1. `worktree.remove`: o controller confere a posse; o serviço confere REQ-022.
2. `removal` checa `git status --porcelain`, `@{u}` e `git rev-list @{u}..HEAD` (REQ-023).
3. Roda `git worktree remove <pasta>`, depois `git branch -d flow/issue-<N>` (REQ-024; REQ-026 se o segundo falhar).
4. Grava `removed_at` e `removed_by`.

## 17. Decisões técnicas

### DEC-01 — Publicação como sessão própria, conduzida pelo serviço de sessões
- **Decisão:** finalidade `publish` aberta pelo `SessionLauncher`, com o resultado lido por um passo do serviço de sessões, como o ciclo de revisão.
- **Alternativas consideradas:**
  - Mensagem para a última sessão do trabalho. Rejeitada: a sessão pode estar encerrada ou ser de outro agente, e mistura implementação com publicação.
  - Commits e PR pela API do Flow Dev, sem agente. Rejeitada: perde a divisão lógica dos commits que a skill faz e exigiria token de escrita no servidor.
- **Consequências:**
  - Reaproveita a conversa, as perguntas, as permissões, as contas por trabalho e a captura.
  - O resultado depende de a IA gravar o relatório; REQ-018 cobre a falta dele.

### DEC-02 — Tabela nova, sem a legada
- **Decisão:** criar `task_publications`.
- **Alternativa considerada:** `task_execution_actions` com o kind `open_pull_request`. Rejeitada: é do fluxo Compozy removido, não tem sessão nem relatório, e a revisão já descartou as legadas (DEC-05 da spec da revisão).
- **Consequências:** a migration 0034 fica como resto histórico.

### DEC-03 — Relatório por publicação, apagado depois de lido
- **Decisão:** a sessão grava em `.flow-spec/publicacao/<id>.md`, dentro da pasta. O Flow Dev guarda o texto e apaga o arquivo.
- **Alternativas consideradas:**
  - Pasta da sessão, fora do repositório. Rejeitada: o Codex em `workspace-write` e o Claude fora do bypass não escrevem fora do workspace sem pedir.
  - Deixar o arquivo na pasta. Rejeitada: o worktree ficaria sujo, e REQ-023 nunca deixaria remover.
- **Consequências:** a skill já proíbe incluir `.flow-spec/` nos commits; o ID no caminho evita ler relatório antigo (B-04).

### DEC-04 — Origem da branch no git config
- **Decisão:** gravar `branch.flow/issue-<N>.flowbase` quando o Flow Dev cria a branch, no worktree (REQ-013) e sem worktree (REQ-011). Ler esse valor para preencher a base, com a branch padrão do origin (`refs/remotes/origin/HEAD`) como alternativa.
- **Alternativa considerada:** coluna em `task_worktree_choices`. Rejeitada: não cobre a branch criada sem worktree e se descola da branch real quando ela é recriada.
- **Consequências:** o padrão já foi usado no `localTaskWorktree` antigo. Se a branch for apagada fora do Flow Dev, a origem some junto, e a base cai na padrão.

### DEC-05 — Encerramento pela escolha de worktree
- **Decisão:** `removed_at` na escolha de worktree. O `SessionFolderService.resolve`, por onde passam todas as aberturas de sessão (rota, tarefas, plano, revisão e publicação), recusa com `work_closed`.
- **Alternativa considerada:** checar o encerramento em cada controller. Rejeitada: há vários pontos de abertura, e esquecer um reabriria o trabalho.
- **Consequências:** um único ponto de recusa; a tela usa o mesmo campo para esconder as ações.

## 18. Segurança, privacidade e permissões

- A posse é conferida no controller, contra o banco, em `start` e em `remove` (REQ-027). A tela só esconde.
- A sessão roda com a conta escolhida para o trabalho (Issue #6) e com o modo de permissão padrão das sessões. Fora do bypass, `git push` e `gh` pedem permissão na conversa.
- A URL só é aceita se apontar para o repositório do projeto (REQ-016). Um texto da Issue que mande abrir PR em outro repositório não chega a virar link na tela.
- O texto da Issue no prompt é tratado como dado, conforme a regra da skill.
- NFR-01: nem o relatório nem a saída do git vão para os logs.

## 19. Observabilidade

- Logs estruturados, no padrão de `reviewLog`:
  - `publication_started` (`publicationId`, `taskId`, `sessionId`, `agent`, `branchCreated`);
  - `publication_finished` (`state`, `durationMs`, motivo resumido de §7.3, sem o texto do relatório);
  - `worktree_removed` (`taskId`, `branchDeleted`).
- O estado e o motivo ficam no banco para a tela.

## 20. Migração, rollout e reversão

- A migration 0059 é aditiva. O rollback apaga `task_publications`, as colunas `removed_*` e o valor `publish` do check. Antes, as sessões `publish` precisam ser apagadas ou ter a finalidade trocada; o rollback faz isso.
- Sem feature flag: a aba só aparece quando a publicação é liberada.
- O que ficou no git (commits, push, PR, `flowbase`) não volta com o rollback.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A IA não grava o relatório ou foge do formato | Média | Médio | REQ-018 com motivo e Tentar de novo; o parser aceita espaços e caixa |
| O sandbox do Codex bloqueia a rede do push | Média | Médio | O motivo aparece; a operadora troca de agente ou de modo |
| Trocar de branch na pasta compartilhada atrapalha outro trabalho | Baixa | Alto | REQ-012 checa sessões ativas na pasta antes |
| Commits herdados da branch de origem entram no PR | Média | Médio | A base vem da origem registrada (DEC-04) e é editável |
| O passo lê o relatório antes de a IA terminar de escrevê-lo | Baixa | Médio | Só lê com o turno concluído |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Ferramentas:**
  - Vitest em `packages/api`: testes rápidos e `test:integration` com Postgres real descartável;
  - Vitest com Testing Library em `apps/web`;
  - Playwright com o ambiente da skill `e2e-environment` (porta 3100, worker de sessões, runtime roteirizado).
- **Fronteiras reais:**
  - **Postgres:** índice parcial, transição condicionada e FKs são risco, por isso banco real.
  - **Git:** em repositórios temporários reais, com um bare como `origin`, porque `switch -c` com mudanças pendentes, `worktree remove` e `branch -d` têm semântica que um dublê esconderia.
  - **Agente:** substituído pelo runtime roteirizado, cujo `write_file` grava o relatório. O `gh` nunca roda nos testes.
- **Entradas controladas:** relógio injetado (`now`), chave de pedido fixa, ID da publicação conhecido para montar o caminho do relatório.
- **Jornada e2e:** revisão aprovada → publicar → relatório `OPENED` → link e Publicado → remover worktree → ações escondidas.
- **Sem prova automática:** a skill real com Claude e Codex fazendo commits, push e `gh pr create` num repositório de verdade; o comportamento do sandbox do Codex e das permissões do Claude no push.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-001–004, US-01 cen. 4, US-02 cen. 1–4, US-05 cen. 2 | libera com ciclo Parada ou em andamento; libera rota direta sem revisão aprovada; motivo errado ou fora da prioridade | regras puras | Último ciclo Aprovada ou Ressalvas aceitas libera; Parada/Falhou/em andamento recusam em qualquer rota; direta sem ciclo aprovado recusa mesmo após turno concluído; sessão rodando recusa; encerrado vence os demais |
| V-02 | REQ-005–008, US-01 cen. 1, US-04 cen. 1, B-02 | base não vem da origem; referência Closes em ciclo parcial; base inválida aceita | regras puras + git temporário para ler `flowbase` | escolha lembrada e padrão; `flowbase` > origin/HEAD; parcial → Refs, direta → Closes; vazia, inválida e igual à branch recusadas |
| V-03 | REQ-009, REQ-010, REQ-027, US-01 cen. 2, B-06 | duas publicações simultâneas; leitor publica; sessão sem finalidade `publish` | serviço + Postgres real + launcher com runtime roteirizado | inicia e grava a sessão; segunda chamada concorrente recusa; mesma chave devolve a mesma; não operadora recebe FORBIDDEN |
| V-04 | REQ-011–013, US-04 cen. 2–3, B-03 | troca de branch perde mudanças; troca com sessão ativa na pasta; `flowbase` não gravado | git real (repo temporário + bare) + Postgres | `feature/x` sujo → `flow/issue-42` com as mudanças e origem; já em `flow/issue-42` não muda; branch existente recusa; sessão ativa recusa sem trocar; worktree novo grava origem |
| V-05 | REQ-014–016, US-01 cen. 3, B-04, B-09 | relatório não é apagado; sessão não é encerrada; URL de outro repo aceita | `publicationReport` puro + `PublicationStep` com Postgres e runtime roteirizado | `OPENED` válido → aberto, arquivo apagado, sessão encerrada; URL de outro repo → bloqueado; relatório de outro ID ignorado |
| V-06 | REQ-017–019, US-03 cen. 1–3, §7.3, B-05, B-07 | turno sem relatório fica Publicando para sempre; motivo do relatório perdido; pergunta tratada como fim | `PublicationStep` + Postgres + runtime roteirizado | `BLOCKED` com motivo e commits; sem relatório; fora do formato; sessão encerrada antes; falha ao abrir; pergunta pendente mantém Publicando; reinício retoma; Tentar de novo cria nova |
| V-07 | REQ-022–026, US-06 cen. 1–2, B-08, NFR-02 | remove com mudanças ou commits não enviados; usa força; marca removido sem apagar | git real (worktree + bare) + Postgres | limpo e sincronizado remove pasta e branch; sujo, à frente do origin e sem upstream recusam; `branch -d` falha → removido com aviso; sessão aberta recusa |
| V-08 | REQ-025, US-06 cen. 3, DEC-05 | uma porta de abertura esquecida reabre o trabalho | `SessionFolderService` + Postgres | resolve recusa `work_closed` para rota, plano, revisão e publicação |
| V-09 | §7.1, §7.2, REQ-020, REQ-021, US-05 cen. 1, NFR-04 | aba no lugar errado; botões para leitor; link some depois de um bloqueio; polling não para | componentes com Testing Library e cliente falso | cada estado da tabela 7.1; leitor sem botões; Publicar de novo; link mantido após bloqueio; polling só em Publicando; motivo visível |
| V-10 | `publish` no contexto da sessão | skill não copiada e sessão sem a instrução | `FileSessionContextBuilder` em pasta temporária | `flow-pull-request` presente no plugin; `missingSkills` acusa se faltar |
| V-11 | Comportamento que não muda | prompts de rota passam a pedir commit; ordem das abas muda | testes de prompt e `stageTabs` existentes, ajustados | instruções de rota inalteradas; abas antigas na mesma ordem |
| V-12 | US-01 + US-06 ponta a ponta | partes não conectadas | Playwright: UI + API + Postgres e2e + worker com runtime roteirizado e worktree real | revisão aprovada semeada → Publicar → relatório `OPENED` → link e "Publicado" → Remover worktree → "Worktree removido" e ações escondidas |
| V-13 | REQ-002, RN-08 e US-02; propriedade compartilhada com [task 06 da spec da execução direta](../revisao-na-execucao-direta/task_06.md) | publicação direta liberada sem o último ciclo aprovado ou com ciclo aprovado antigo | regras puras da elegibilidade | V-13a: direta sem ciclo, mesmo após turno concluído → `review_not_approved`; V-13b: último ciclo Aprovada → liberada; V-13c: Ressalvas aceitas → liberada, antes disso bloqueada; V-13d: ciclo Aprovada antigo seguido por novo ciclo `reviewing`, `executing`, `failed` ou `stopped` → bloqueada |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam.
- `pnpm --dir apps/web test` passa.
- `pnpm typecheck` e `pnpm lint` passam.
- `pnpm --dir apps/web e2e:prepare`, seguido do spec de publicação (V-12), passa sem `fixme` nem `skip`.
- A migration 0059 e o rollback estão registrados conforme `packages/api/drizzle/MIGRATION.md`.
- `.claude/skills/flow-pull-request` e `.agents/skills/flow-pull-request` são iguais, e `packages/api/resources/pull-request` foi removida.
- `apps/web/PRODUCT.md` registra a Publicação e o encerramento por remoção do worktree, no lugar de "o Flow Dev não remove worktrees".
- Nenhum `[PRECISA ESCLARECER]` restante.

---

## Questões em aberto

Nenhuma. As decisões da operadora (2026-11-26) estão em §4, §6 e §7:
- Revisão Aprovada ou ressalvas aceitas em todas as rotas, inclusive a direta; sem ciclo aprovado, a publicação fica bloqueada.
- Sem worktree, o Flow Dev cria `flow/issue-<N>` a partir da branch atual.
- A base é a branch de origem, editável.
- Refs só para revisão parcial.
- O agente é escolhido na tela e lembrado.
- Publicar de novo e Tentar de novo.
- Remover worktree bloqueia com pendências e apaga a branch local, o que encerra o trabalho local.

## Sugestões fora do escopo

- **Marca "Publicado" e link do PR na lista de trabalhos ativos:** dá para ver o que já saiu sem abrir cada trabalho.
- **Acompanhar o estado do PR (aberto, mergeado, fechado):** permitiria arquivar o trabalho sozinho depois do merge.
- **Voltar a pasta configurada para a branch anterior depois de publicar sem worktree:** deixaria a pasta pronta para o próximo trabalho.

## Histórico

- 2026-11-26 — Criação da spec, com três rodadas de perguntas respondidas pela operadora.
