# Spec: Aba "Teste manual" com instruções geradas e botão para abrir o projeto pronto

> **Status:** Em revisão · **Data:** 2026-12-09 · **Nível:** L4 ancorada (várias camadas e sessões; depois, spec-to-tasks)
> **Issue:** #41 · **Rota aprovada:** PRD · Complexidade Alta
> **Contexto lido:** `apps/web/src/features/issues/assigned-work/{stageTabs.ts,components/OperatorStages.tsx,reviewModel.ts,taskSetModel.ts}`; `docs/specs/repaginacao-das-etapas/spec.md` (barra da etapa, sub-abas); `docs/specs/etapa-de-qa/spec.md` (ciclo reaproveitado com `kind`); `docs/specs/publicacao-com-commits-e-pr/spec.md` (DEC-03, relatório em `.flow-spec/`); `packages/api/src/application/services/{publication/publicationStep.ts,publication/publicationLaunch.ts,plan-run/planRunCompleter.ts,terminal/directExecutionFinishStep.ts,review/reviewCycleFinisher.ts}`; `application/terminal/{sessionPurposeKind.ts,sessionContext.ts}` (`FLOW_DEV_SKILLS`); `infra/worktrees/{worktreeEnvFiles.ts,worktreeProjectCleanup.ts}`; `infra/terminal/zenityFolderPicker.ts`; `drizzle/0033_open_worktree_command.sql`, `0053_review_cycles.sql`, `0059_task_publications.sql`, `0061_qa_cycles.sql`.

## Resumo para revisão

- **O que muda:** quando a execução termina (todas as tarefas concluídas, ou a execução direta encerrada), o Flow Dev abre sozinho uma sessão de agente que escreve as instruções de teste manual. Uma nova aba, **Teste manual**, entre QA e Publicação, mostra duas sub-abas:
  - **Teste local:** preparo, o que testar e como testar, além do botão **Abrir para testar**. O botão abre uma janela de terminal na pasta do trabalho, roda os passos de preparo, abre o VS Code e abre o navegador quando o app responde;
  - **Produção:** envs, migrations, pacotes e outros itens.

  Depois de cada ciclo de Revisão ou de QA que teve correção, as instruções são geradas de novo, também sozinhas.
- **Por quê:** ao fim das tarefas, a operadora não tem um roteiro curto para testar a feature nem uma lista do que precisa ir para produção.
- **Decisões principais:**
  - DEC-01: geração por sessão de agente com uma skill nova;
  - DEC-02: o relatório vai para `.flow-spec/teste-manual/<id>.md` e é guardado no banco;
  - DEC-03: gatilhos detectados por um passo do worker;
  - DEC-04: o preparo vem num bloco estruturado, e o servidor só executa o que está gravado;
  - DEC-05: terminal real do desktop (gnome-terminal), não o dialog do Flow Dev.
- **Riscos principais:**
  - os comandos de preparo são escritos por um agente e rodam na máquina da operadora. Mitigação: só a operadora aciona, os comandos aparecem na aba antes do clique e o servidor executa somente a versão gravada;
  - sem botão manual, uma geração que falha deixa a aba sem instruções até a próxima correção (decisão da operadora, ver Riscos).
- **Como vamos verificar:**
  - testes de regra (parser do bloco e do documento, decisão dos gatilhos);
  - passo do worker com Postgres real e runtime roteirizado;
  - lançador do desktop com spawn dublê;
  - componentes da aba;
  - uma jornada Playwright: tarefas concluídas, instruções geradas, botão aciona o lançador dublê.
- **Pendências:** nenhuma. A Q-01 foi respondida: refazer a execução também gera de novo (REQ-009).

---

# Parte 1 — Produto (o quê e por quê)

## 1. Contexto e problema

O detalhe de um trabalho mostra uma etapa por vez em abas: Planejamento · Spec · Tarefas · Revisão · QA · Publicação · Detalhes. Cada aba abre com a barra da etapa (estado e ações) e pode ter sub-abas. Na rota PRD, a execução acontece nas sessões do plano, dentro de Tarefas. Na execução direta, acontece na sessão da rota, dentro de Planejamento. Depois vêm a Revisão e o QA (opcional), ciclos automáticos que podem corrigir o código, e por fim a Publicação, que abre o PR e remove o worktree.

Nenhuma etapa responde, de forma curta, a duas perguntas que a operadora faz antes de publicar:
1. **Como eu testo isso agora, na minha máquina?** Que comandos preparam o projeto, que tela abrir e o que conferir.
2. **O que precisa ir para produção junto?** Variáveis de ambiente novas, migrations, pacotes e outros ajustes.

Hoje ela precisa ler a spec, as tarefas e o diff para montar isso sozinha. O Flow Dev já copia os arquivos `.env` do clone para o worktree quando o cria, mas não sobe nada.

## 2. Usuários e papéis

| Papel | O que precisa | O que pode fazer na aba |
|---|---|---|
| Pessoa operadora (reivindicou o trabalho e pode operar) | Testar a feature rápido e saber o que levar para produção | Ler, abrir o projeto pronto ("Abrir para testar") e ver o terminal da sessão de geração |
| Leitora (membro do projeto sem operar) | Acompanhar o que será testado e entregue | Ler e ver o terminal em modo leitura. Não vê "Abrir para testar" |

Ninguém inicia, gera de novo ou edita as instruções à mão (decisão da operadora).

## 3. Objetivos

- O-1: ao fim da execução, a operadora encontra as instruções prontas numa aba, sem pedir nada.
- O-2: com um clique, o projeto fica o mais pronto possível para o teste: pasta aberta no editor, preparo rodando num terminal visível e navegador na tela a testar.
- O-3: a aba lista o que levar para produção, separado do teste local.
- O-4: depois das correções da Revisão e do QA, as instruções acompanham o código sem ação da operadora.

## 4. Fora de escopo

- **Gerar ou editar as instruções à mão.** Decisão da operadora: só a geração automática existe.
- **Checklist para marcar itens como feitos.** Decisão da operadora: a aba só informa.
- **Executar o deploy ou aplicar algo em produção.** A aba só lista o que levar.
- **Histórico de versões navegável.** A aba mostra a versão mais recente pronta. Versões antigas ficam guardadas, mas não aparecem na tela.
- **Gravar as instruções no repositório ou no PR.** Decisão da operadora: ficam só no Flow Dev.
- **Outros sistemas operacionais.** O botão usa o terminal e o abridor do desktop Linux, como o seletor de pasta atual (B-05 cobre a ausência).
- **Mudar a regra que escolhe a aba inicial, a lista Em andamento ou as notificações.** Ver Sugestões.
- **Reaproveitar o comando local `open_worktree`.** Ele existe só na constraint do banco, de um conector antigo, e nada no código o usa.

## 5. Histórias de usuário

### US-01 — Encontrar as instruções prontas ao fim da execução (P1)
Como pessoa operadora, quero que, ao terminar a execução, apareça uma aba com o passo a passo de teste local e a lista do que levar para produção, para testar sem montar o roteiro sozinha.
- **Por que P1:** é o pedido central da Issue.
- **Teste independente:** concluir a última tarefa de um trabalho e abrir a página.
- **Cenários de aceite:**
  1. **Dado** um trabalho PRD com 5 tarefas, 4 concluídas, **quando** a sessão do plano conclui a quinta, **então** surge a aba "Teste manual" com a barra "Gerando as instruções de teste" e "Ver terminal". A sessão usa o mesmo agente, modelo e esforço da sessão que concluiu a quinta tarefa.
  2. **Dado** a geração terminou, **quando** a operadora abre a aba, **então** a barra diz "Instruções prontas · geradas em 09/12 14:32". A sub-aba "Teste local" mostra os passos de preparo, "O que testar" e "Como testar", e a sub-aba "Produção" mostra Variáveis de ambiente (só nomes), Migrations, Pacotes e Outros, com "Nada" nas seções vazias.
  3. **Dado** um trabalho de execução direta, **quando** o Flow Dev encerra a sessão da rota depois do turno seguinte à aprovação dos critérios, **então** a geração começa do mesmo jeito.
  4. **Dado** um trabalho com 3 de 5 tarefas concluídas e a última sessão do plano encerrada com falha, **quando** a página abre, **então** não existe aba "Teste manual".

### US-02 — Abrir o projeto pronto para testar (P1)
Como pessoa operadora, quero um botão que abra o projeto já preparado, para começar o teste em segundos.
- **Por que P1:** é a primeira restrição da Issue para o teste local.
- **Teste independente:** instruções prontas com três passos de preparo e uma URL, worktree presente.
- **Cenários de aceite:**
  1. **Dado** instruções com os passos `pnpm install`, `pnpm db:migrate` e `pnpm dev` e a URL `http://localhost:3000/settings`, **quando** a operadora clica em "Abrir para testar", **então** abre uma janela de terminal na pasta do trabalho que mostra e roda os três passos em ordem, o VS Code abre a pasta e a aba mostra "Terminal aberto. O navegador abre quando http://localhost:3000/settings responder."
  2. **Dado** o mesmo clique, **quando** a URL passa a responder 40 s depois, **então** o navegador padrão abre nela.
  3. **Dado** que `pnpm db:migrate` falha, **quando** o terminal chega a esse passo, **então** ele para, mostra "Falhou no passo 2 de 3: pnpm db:migrate" e continua aberto num shell na pasta. O terceiro passo não roda.
  4. **Dado** que o PR foi aberto e o worktree removido, **quando** a operadora abre a aba, **então** as instruções continuam visíveis e "Abrir para testar" aparece desabilitado com "A pasta do trabalho não existe mais nesta máquina."

### US-03 — Instruções acompanham as correções (P2)
Como pessoa operadora, quero que, depois das correções da Revisão ou do QA, as instruções sejam geradas de novo, para não testar com um roteiro velho.
- **Teste independente:** instruções prontas, depois um ciclo de Revisão com uma rodada de correção.
- **Cenários de aceite:**
  1. **Dado** instruções prontas e um ciclo de Revisão que corrigiu uma vez e terminou aprovado, **quando** o ciclo termina, **então** uma nova geração começa. A aba continua mostrando a versão anterior, com o aviso "Gerando uma nova versão das instruções".
  2. **Dado** um ciclo de QA aprovado sem nenhuma rodada de correção, **quando** ele termina, **então** nenhuma geração começa.
  3. **Dado** uma geração em curso, **quando** um ciclo de QA com correção termina, **então** uma única nova geração fica na fila e começa quando a atual acabar. Um terceiro gatilho nesse intervalo não cria outra.
  4. **Dado** que a nova geração falha e existe uma versão anterior pronta, **quando** a operadora abre a aba, **então** vê a versão anterior com "A última geração falhou: <motivo>. Mostrando a versão de 09/12 14:32."

## 6. Requisitos funcionais

**Gatilhos e geração**
- **REQ-001** (US-01): QUANDO, num trabalho da rota PRD sem instruções, uma sessão de tarefa assenta e o conjunto de tarefas legível tem todas as tarefas concluídas, o sistema DEVE iniciar uma geração.
- **REQ-002** (US-01): QUANDO, num trabalho de execução direta sem instruções, o sistema encerra a sessão da rota por fim da execução direta, o sistema DEVE iniciar uma geração.
- **REQ-003** (US-01): A geração iniciada por REQ-001 ou REQ-002 DEVE usar o agente, o modelo e o esforço da sessão cujo fim a disparou. As gerações seguintes DEVEM reusar a escolha da primeira.
- **REQ-004** (US-03): QUANDO um ciclo de Revisão ou de QA do trabalho para de corrigir (aprovado, com ressalvas, ressalvas aceitas, falhou ou parado) e alguma sessão de correção desse ciclo terminou depois do início da geração mais recente, o sistema DEVE pedir uma nova geração.
- **REQ-009** (US-03): QUANDO, num trabalho que já tem instruções, a condição do REQ-001 ou do REQ-002 volta a valer por causa de uma sessão que assentou depois do início da geração mais recente, o sistema DEVE pedir uma nova geração.
- **REQ-005** (US-03): SE já houver uma geração em curso quando um pedido chega, ENTÃO o sistema DEVE deixar no máximo um pedido na fila e iniciá-lo quando a geração atual terminar.
- **REQ-006** (US-01): A sessão de geração DEVE receber a Issue, a rota, a spec ou os critérios aprovados quando existirem, a pasta das tarefas quando existir, a branch base do diff e o caminho do relatório, e DEVE usar a skill de instruções de teste manual.
- **REQ-007** (US-01): QUANDO a sessão de geração termina o turno com o relatório presente e válido (§7.3), o sistema DEVE guardar o conteúdo como uma nova versão pronta, apagar o arquivo e encerrar a sessão.
- **REQ-008** (US-03): SE a sessão terminar sem relatório, com relatório inválido, interrompida ou com falha ao iniciar, ENTÃO o sistema DEVE marcar a geração como falha, com o motivo, e encerrar a sessão.

**Aba**
- **REQ-010** (US-01): ENQUANTO o trabalho tiver pelo menos uma geração registrada, o sistema DEVE mostrar a aba "Teste manual" entre QA e Publicação, para quem opera e para quem lê.
- **REQ-011** (US-01): A aba DEVE ter as sub-abas "Teste local" (aberta por padrão) e "Produção", preenchidas com a versão pronta mais recente.
- **REQ-012** (US-01, US-03): A barra da etapa DEVE mostrar o estado conforme §7.2 e a ação "Ver terminal" para a sessão de geração mais recente.
- **REQ-013** (US-03): ENQUANTO houver geração em curso ou na fila e existir versão pronta, a aba DEVE mostrar essa versão com o aviso "Gerando uma nova versão das instruções".
- **REQ-014** (US-03): SE a geração mais recente falhou e existe versão pronta anterior, ENTÃO a aba DEVE mostrar essa versão com "A última geração falhou: <motivo>. Mostrando a versão de <data>".
- **REQ-015** (US-01): SE não houver nenhuma versão pronta, ENTÃO a aba DEVE mostrar "As instruções ainda não estão prontas." durante a geração, ou, depois de uma falha, "A geração falhou: <motivo>. As instruções serão geradas de novo depois da próxima correção na Revisão ou no QA, ou quando a execução for concluída de novo."

**Abrir para testar**
- **REQ-020** (US-02): ENQUANTO houver versão pronta, a operadora puder operar e a pasta do trabalho existir na máquina do Flow Dev, a sub-aba "Teste local" DEVE mostrar a lista numerada dos passos de preparo e o botão "Abrir para testar".
- **REQ-021** (US-02): QUANDO a operadora clica em "Abrir para testar", o sistema DEVE abrir uma janela de terminal na pasta do trabalho que roda os passos de preparo da versão pronta mais recente, em ordem, mostrando "Passo N de M: <comando>" antes de cada um.
- **REQ-022** (US-02): SE um passo terminar com erro, ENTÃO o terminal DEVE parar, mostrar "Falhou no passo N de M: <comando>" e continuar aberto num shell interativo na pasta.
- **REQ-023** (US-02): QUANDO o terminal abre, o sistema DEVE abrir a pasta no VS Code.
- **REQ-024** (US-02): QUANDO o terminal abre e a versão tem URL, o sistema DEVE verificar a URL a cada 2 s, por até 180 s, e abrir o navegador padrão nela na primeira resposta HTTP. Se ela não responder nesse prazo, nada abre.
- **REQ-025** (US-02): O sistema DEVE executar somente os passos e a URL guardados na versão pronta. O pedido do botão não carrega comandos.
- **REQ-026** (US-02): SE a pasta do trabalho não existir na máquina do Flow Dev, ENTÃO o botão DEVE aparecer desabilitado com "A pasta do trabalho não existe mais nesta máquina." e o servidor DEVE recusar o pedido com a mesma mensagem.
- **REQ-027** (US-02): SE a versão não tiver passos de preparo válidos, ENTÃO o botão DEVE abrir o terminal e o editor na pasta sem rodar nada, e a sub-aba DEVE mostrar "As instruções não trouxeram passos de preparo automáticos."
- **REQ-028** (US-02): ENQUANTO o pedido do botão estiver em andamento, o botão DEVE ficar desabilitado.

## 7. Regras de negócio

### 7.1 Permissões

| Ação | Operadora (reivindicou e pode operar, trabalho não encerrado) | Leitora |
|---|---|---|
| Ver a aba, as sub-abas e os avisos | sim | sim |
| Ver o terminal da sessão de geração | sim, responde perguntas e permissões como em qualquer sessão | só leitura |
| Abrir para testar | sim (REQ-020) | não. O servidor recusa com "Só a pessoa operadora pode abrir o projeto para testar." |

As perguntas e permissões que a sessão de geração fizer seguem o fluxo atual de qualquer sessão: a aba fica como "Aguardando você".

### 7.2 Estados da geração e da aba

| Estado da geração mais recente | Estado da aba | Frase da barra | Ações |
|---|---|---|---|
| na fila ou em curso | Em andamento | "Gerando as instruções de teste" | Ver terminal |
| pronta | Concluída | "Instruções prontas · geradas em <dd/mm hh:mm>" | Abrir para testar (só a operadora), Ver terminal |
| falha | Falhou | "A geração falhou: <motivo>" | Ver terminal |

Transições: na fila → em curso → pronta | falha. Uma geração pronta ou com falha não muda mais.

### 7.3 Conteúdo das instruções

- **Seções fixas:** Preparar, O que testar, Como testar e Produção. Produção tem as subseções Variáveis de ambiente, Migrations, Pacotes e Outros. Uma seção vazia diz "Nada".
- **Como testar:** passos numerados, cada um com o resultado esperado.
- **Variáveis de ambiente:** só o nome, onde ela é usada e para que serve. O valor nunca aparece.
- **Preparo:** até 10 passos, cada um uma linha de até 300 caracteres, mais uma URL opcional. A URL tem que ser `http://` ou `https://` em `localhost`, `127.0.0.1` ou `[::1]`. Um preparo fora dessas regras é descartado inteiro (REQ-027). O resto da versão vale.
- **Relatório válido:** o arquivo existe, tem até 100 KB e tem as quatro seções. Fora disso, a geração falha com o motivo: "A sessão terminou sem as instruções.", "As instruções passaram de 100 KB." ou "As instruções vieram sem a seção <nome>.".

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Todas as tarefas concluídas por sessões avulsas, sem execução do plano | Gera do mesmo jeito: o gatilho é o conjunto todo concluído, não o fim do plano | REQ-001 |
| B-02 | Conjunto ilegível (problema de leitura) ou vazio | Não gera | REQ-001 |
| B-03 | Clique duplo ou dois cliques seguidos | O botão fica desabilitado durante o pedido. Depois dele, um novo clique abre outra janela | REQ-028 |
| B-04 | A versão muda entre o carregamento da aba e o clique | Executa a versão pronta mais recente no servidor e mostra seus passos na resposta | REQ-025 |
| B-05 | gnome-terminal ausente ou sem display | Recusa com "Não foi possível abrir um terminal nesta máquina." | REQ-021 |
| B-06 | VS Code ou abridor do navegador ausentes | O terminal abre mesmo assim, e a resposta avisa "O VS Code não foi encontrado." ou "Não foi possível abrir o navegador." | REQ-023–024 |
| B-07 | Sessão de geração pausada por limite de uso e interrompida | Falha com o motivo da interrupção (regra atual de interrupção) | REQ-008 |
| B-08 | Trabalho em modo clone (sem worktree) | A pasta do trabalho é o clone. Tudo vale igual | REQ-021 |
| B-09 | Publicação pedida, em modo clone, com a geração em curso | A Publicação recusa com o erro atual de pasta ocupada até a geração terminar | §9 |
| B-10 | Ciclo de Revisão que vai a "com ressalvas", corrige e volta a "com ressalvas" | Cada parada com correção nova depois do início da última geração pede uma geração. Parar de novo sem nova correção não pede | REQ-004 |
| B-11 | Ciclo para enquanto ainda não existe nenhuma geração (execução ainda incompleta) | Não pede: REQ-004 só vale para trabalhos com instruções | REQ-004 |

## 9. Comportamento que não muda

- QUANDO o trabalho não tem geração registrada, o sistema DEVE CONTINUAR A mostrar as mesmas abas de hoje, na mesma ordem.
- O sistema DEVE CONTINUAR A escolher a aba inicial pelas regras atuais. A nova aba nunca é a inicial.
- A Revisão, o QA, a Publicação e o plano DEVEM CONTINUAR com os mesmos gatilhos, estados e permissões. A sessão de geração conta como sessão ativa na pasta, como qualquer outra (B-09).
- A Publicação DEVE CONTINUAR a não fazer commit de `.flow-spec/`.
- A cópia dos `.env` ao criar o worktree e o `worktree:cleanup` depois do PR DEVEM CONTINUAR iguais.

## 10. Requisitos não funcionais

- **NFR-01** (segurança): nenhum comando vindo do navegador é executado. O servidor monta o terminal a partir da versão gravada, com o cwd fixo na pasta do trabalho e sem `LD_PRELOAD` no ambiente.
- **NFR-02** (privacidade): o prompt da geração não inclui o conteúdo de arquivos `.env`, e as instruções listam só nomes de variáveis (§7.3). O Flow Dev não verifica o texto. Ver Riscos.
- **NFR-03** (desempenho): a resposta de "Abrir para testar" chega em até 2 s. A espera pela URL acontece depois da resposta, sem bloquear o pedido.
- **NFR-04** (acessibilidade): o botão e as sub-abas seguem os componentes atuais, com nome acessível e foco por teclado.

## 11. Premissas e dependências

- O servidor do Flow Dev roda na mesma máquina e na mesma sessão gráfica das pastas dos trabalhos, como já exige o seletor de pasta com zenity.
- O agente escreve passos de preparo corretos para o projeto. O Flow Dev não valida se eles funcionam.
- A conta de assinatura da sessão de geração segue a regra atual das contas por trabalho.

---

# Parte 2 — Técnica (como)

## 12. Visão geral da solução

A geração segue o molde da Publicação (DEC-01, DEC-02):
1. O registro da geração cria uma sessão com o propósito novo `manual_test` na pasta do trabalho.
2. O prompt manda a skill `manual-test-guide` gravar o relatório em `.flow-spec/teste-manual/<id>.md`.
3. Um passo do worker de sessões espera o turno terminar, lê o arquivo, valida, guarda o conteúdo no banco, apaga o arquivo e encerra a sessão.

Os gatilhos (REQ-001, REQ-002, REQ-004) ficam num passo próprio do worker, que avalia o estado no banco a cada tick e é idempotente pelos índices da tabela (DEC-03).

O botão chama uma procedure tRPC que abre o terminal, o editor e o navegador a partir da versão gravada (F4, DEC-04, DEC-05). A aba entra na lista de `OperatorStages` como as demais, com barra e sub-abas no padrão da Issue #38.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Migration 0066 | Tabela de gerações; `manual_test` na constraint de propósito | `packages/api/drizzle/` | Novo |
| `SESSION_PURPOSES`, `FLOW_DEV_SKILLS` | Propósito `manual_test`; skill `manual-test-guide` | `application/terminal/` | Alterado |
| Skill `manual-test-guide` | Ler a Issue, a spec ou os critérios, as tarefas e o diff; escrever o relatório no formato do §15.2 | `.claude/skills/` e o espelho `.agents/skills/` | Novo |
| `ManualTestGuideDao` | Criar, enfileirar, promover e concluir gerações; ler a mais recente e a pronta mais recente | `application/database/dao/` + `infra/database/dao/` | Novo |
| `ManualTestTriggerStep` | Avaliar REQ-001, REQ-002 e REQ-004 e chamar o serviço | `application/services/manual-test/` | Novo |
| `ManualTestGuideService` | Pedir uma geração (REQ-005), lançar a sessão (REQ-003, REQ-006), promover a fila | idem | Novo |
| `ManualTestGuideStep` | Concluir a geração ao fim do turno (REQ-007, REQ-008), no molde de `PublicationStep` | idem | Novo |
| `manualTestReport` | Validar as seções e o tamanho e extrair o bloco de preparo (§7.3) | idem | Novo |
| `ManualTestReportFiles` | Ler e apagar `.flow-spec/teste-manual/<id>.md` | `application/manual-test/` + `infra/manual-test/` | Novo |
| `DesktopTestLauncher` | Script temporário, `gnome-terminal`, `code`, espera da URL e `xdg-open` | `application/manual-test/` (porta) + `infra/manual-test/` | Novo |
| `ManualTestController` + router `manualTest` | `get` e `open`, com autorização | `controllers/`, `routers/` | Novo |
| Composição do worker | Registrar os dois passos | `infra/sessionWorkerComposition.ts` | Alterado |
| `useManualTestTab`, `ManualTestStage`, sub-abas, barra | Aba, estados, avisos e botão | `apps/web/src/features/issues/assigned-work/` | Novo |
| `OperatorStages`, `stageTabs.ts` | Inserir a aba entre QA e Publicação | idem | Alterado |
| Lançador dublê de e2e | Gravar as chamadas em vez de abrir o desktop | `packages/api/test/e2e/` + variável do `.env.e2e` | Novo |

## 14. Modelo de dados

Uma tabela nova, `task_manual_test_guides`, com uma linha por geração. Nenhum dado existente muda: trabalhos antigos ficam sem linhas e, portanto, sem aba (§9).

| Campo | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | |
| `task_id`, `project_id` | uuid FK | `on delete cascade` em `task_id`, como as tabelas de ciclo |
| `host_id` | text | Máquina que roda a sessão |
| `trigger` | text | `tasks_completed` · `direct_finished` · `review_fixed` · `qa_fixed` |
| `source_session_id` | uuid null | Sessão que disparou (REQ-003) |
| `source_cycle_id` | uuid null | Ciclo que disparou (REQ-004) |
| `actor_id` | uuid FK users | Ator da sessão de origem, ou de quem iniciou o ciclo |
| `agent`, `model`, `effort` | text | Escolha usada (REQ-003) |
| `state` | text | `queued` · `generating` · `ready` · `failed` |
| `session_id` | uuid null FK | Sessão de geração |
| `content` | text null | Markdown completo (só quando `ready`) |
| `prepare_steps` | jsonb null | `{ url: string \| null, steps: string[] }`, já validado. `null` quando o preparo foi descartado |
| `reason` | text null | Motivo da falha |
| `revision` | integer | Concorrência otimista, como em publicação |
| `created_at`, `started_at`, `finished_at` | timestamptz | |

Índices:
- único parcial `(task_id) WHERE state = 'queued'`;
- único parcial `(task_id) WHERE state = 'generating'`;
- `(task_id, created_at DESC)`;
- `(host_id, state)`.

A constraint `task_terminal_sessions_purpose_check` mantém os oito valores da 0061 e acrescenta `manual_test`. Há rollback em `0066_manual_test_guides_rollback.sql`.

## 15. Interfaces e contratos

### 15.1 tRPC

```ts
manualTest.get: { projectId, taskId } -> ManualTestView | null   // null = sem aba
type ManualTestView = {
  latest: { id; state: "queued" | "generating" | "ready" | "failed"; reason: string | null; sessionId: string | null };
  ready: { id; finishedAt: string; content: string; prepare: { url: string | null; steps: string[] } | null } | null;
  folderAvailable: boolean;   // REQ-026, calculado no servidor
};
manualTest.open: { projectId, taskId } -> { steps: string[]; url: string | null; notices: string[] }
// erros: FORBIDDEN (não opera), PRECONDITION_FAILED (sem versão pronta | pasta ausente | terminal indisponível)
```

`get` usa a mesma autorização de leitura do trabalho. `open` exige operar e reivindicar, com o trabalho local não encerrado, no controller, perto dos dados.

### 15.2 Relatório da skill

```markdown
# Teste manual — Issue #<n>
## Preparar
```flow-dev-teste-manual
url: http://localhost:3000/settings
- pnpm install
- pnpm --dir packages/api db:migrate
- pnpm dev
```
## O que testar
## Como testar
## Produção
### Variáveis de ambiente
### Migrations
### Pacotes
### Outros
```

O parser segue a convenção do bloco `flow-dev-troca-de-rota` (`routeSwitchBlock.ts`): procura um único bloco com esse rótulo, a linha `url:` é opcional e cada passo é uma linha `- `. Mais de um bloco descarta o preparo.

### 15.3 Portas

```ts
interface ManualTestReportFiles { read({ folder, guideId }): Promise<string | null>; remove({ folder, guideId }): Promise<void> }
interface DesktopTestLauncher {
  open(input: { folder: string; steps: string[]; url: string | null }): Promise<{ notices: string[] }>; // lança TerminalUnavailable
}
```

## 16. Fluxos principais

**F1 — Primeira geração (rota PRD).**
1. Uma sessão `plan_item` assenta (waiting com turno concluído, ended ou interrupted).
2. `ManualTestTriggerStep` encontra trabalhos do host sem nenhuma geração (ou, pelo REQ-009, com sessão `plan_item` ou `route` assentada depois do `created_at` da geração mais recente) e com uma sessão `plan_item` assentada desde o último tick, e lê o conjunto de tarefas pelo leitor atual.
3. Se o conjunto está legível e todas as tarefas estão `completed`, chama `request({ trigger: "tasks_completed", sourceSessionId })`.
4. O serviço insere a geração como `generating` (o índice único impede duplicata), lança a sessão `manual_test` com a escolha da sessão de origem e grava `session_id`. Uma falha no lançamento vira `failed` com o motivo, como em `launchPublication`.

**F2 — Gatilho por correção.**
1. Um ciclo (`kind` review ou qa) entra em `approved`, `caveats`, `accepted`, `failed` ou `stopped`.
2. O passo verifica se existe sessão `review_execute` ou `qa_execute` do ciclo, terminada depois do `created_at` da geração mais recente do trabalho.
3. Se houver geração `generating`, insere `queued` (no máximo uma, garantido pelo índice). Se não, insere `generating` e lança.
4. A escolha vem da primeira geração do trabalho.

**F3 — Conclusão.** `ManualTestGuideStep` replica as guardas de `PublicationStep`:
1. ignora `asking` ou pendência;
2. aceita waiting com turno concluído, ended, interrupted ou launch_failed;
3. valida o relatório (`manualTestReport`) e conclui `ready` ou `failed`;
4. apaga o arquivo, pede `requestEnd` e promove a `queued` do trabalho para `generating`, lançando a sessão dela.

**F4 — Abrir para testar.**
1. `open` autoriza, carrega a geração `ready` mais recente e resolve a pasta (worktree ou clone, como em `publicationLaunch`).
2. Confere se a pasta existe e chama `DesktopTestLauncher.open`.
3. O lançador grava `<state>/manual-test/<guideId>-<timestamp>.sh`, que roda `set -u` e, para cada passo, faz `echo "Passo N de M: …"`, roda o passo e, em caso de erro, mostra a mensagem de falha e encerra com `exec bash`. Ao fim também roda `exec bash`.
4. Executa `gnome-terminal --working-directory=<pasta> -- bash <script>` sem shell intermediário e com o ambiente de `terminalEnvironment`, sem `LD_PRELOAD`.
5. Executa `code <pasta>`.
6. Responde. Em segundo plano, faz a espera da URL do REQ-024 e chama `xdg-open`.

## 17. Decisões técnicas

### DEC-01 — Geração por sessão de agente com skill própria
- **Decisão:** usar uma sessão `manual_test` com a skill `manual-test-guide`, escolhida pela operadora como geração automática.
- **Alternativas consideradas:** montar a aba sem agente, só com os arquivos novos de migration, env e pacotes. Recusada: não gera "o que testar" nem "como testar". Reaproveitar a `qa-report`: escreve personas e jornadas longas na árvore `docs/qa/`, o oposto de "rápido e objetivo".
- **Consequências:** cada geração custa uma sessão. A qualidade depende do modelo (Sem prova automática).

### DEC-02 — Relatório em `.flow-spec/teste-manual/<id>.md`, guardado no banco
- **Decisão:** o mesmo molde da Publicação (DEC-03 dela). O conteúdo e o preparo validado vão para a tabela, e o arquivo é apagado.
- **Alternativas consideradas:** arquivo versionado no repositório. Recusada pela operadora: não deve entrar no PR. Captura como artefato da aba Artefatos: depende de a skill estar ativa e do caminho dentro do repositório, e não sobrevive à remoção do worktree com preparo validado.
- **Consequências:** as instruções continuam visíveis depois que o worktree é removido. Nada novo entra em commits, porque a Publicação já ignora `.flow-spec/`.

### DEC-03 — Gatilhos num passo do worker, idempotentes por índice
- **Decisão:** um `ManualTestTriggerStep` avalia o estado no banco a cada tick e conta com os índices únicos parciais de `queued` e `generating`.
- **Alternativas consideradas:** chamar o serviço dentro de `PlanRunCompleter`, `DirectExecutionFinishStep` e `ReviewCycleFinisher`. Recusada: tarefas concluídas por sessões avulsas não passam pelo completer (B-01), e espalhar a regra por três serviços acopla etapas que hoje não se conhecem.
- **Consequências:** atraso de até um tick. Uma única peça testável decide os gatilhos.

### DEC-04 — Preparo estruturado, executado só a partir do banco
- **Decisão:** usar um bloco `flow-dev-teste-manual`, validado na conclusão (§7.3). O botão não envia comandos (REQ-025).
- **Alternativas consideradas:** script `flow:manual-test` por convenção no projeto. Recusada pela operadora em favor de um preparo específico para cada feature. Rodar o texto livre de "Preparar": inseguro e impossível de validar.
- **Consequências:** quem pode escrever no banco ou controlar o agente decide os comandos. É o mesmo nível de confiança que as sessões já têm na pasta.

### DEC-05 — Terminal real do desktop, não o dialog do Flow Dev
- **Decisão:** usar `gnome-terminal` + `code` + `xdg-open`.
- **Alternativas consideradas:** rodar o preparo numa sessão do Flow Dev. Recusada: o app precisa continuar rodando depois, e a pessoa precisa de um shell interativo para Ctrl+C e para rodar de novo. Detectar `x-terminal-emulator`: fica como sugestão.
- **Consequências:** funciona só no Linux com GNOME Terminal (B-05). É o mesmo recorte do zenity.

### DEC-06 — Sub-abas "Teste local" e "Produção"
- **Decisão:** usar duas sub-abas no padrão da Issue #38, com "Abrir para testar" na barra, visível sem rolar.
- **Alternativas consideradas:** um painel único com as duas seções. A Issue separa os dois momentos, e o padrão de sub-abas já existe.
- **Consequências:** a lista de passos fica no topo de "Teste local", logo abaixo da barra.

## 18. Segurança, privacidade e permissões

- `open` reaplica no servidor a regra do §7.1 e nunca confia no `folderAvailable` do cliente.
- O comando é montado com `spawn` em forma de argumentos, sem `shell: true`. O script fica no diretório de estado, com modo 0600, e cada passo é escrito literalmente no script, sem interpolar dados do cliente.
- Abuso: um membro sem operar chamando `open` recebe FORBIDDEN, e o servidor registra o log `manual_test.open_refused`.
- O prompt passa caminhos, não conteúdo de `.env` (NFR-02).

## 19. Observabilidade

Os logs estruturados seguem o `sessionLog`:
- `manual_test.requested` (trigger, guideId, queued);
- `manual_test.started` (sessionId, agent);
- `manual_test.finished` (state, durationMs, reason);
- `manual_test.open` (guideId, steps, hasUrl, notices);
- `manual_test.open_refused` (reason).

Os comandos não entram nos logs.

## 20. Migração, rollout e reversão

- A migration 0066 é aditiva. Antes do primeiro e2e, rodar `e2e:prepare`.
- **Rollout:** os trabalhos que já concluíram a execução antes da 0066 não ganham instruções retroativamente, porque o gatilho exige uma sessão que assente depois do deploy.
- **Reversão:** o rollback apaga a tabela e restaura a constraint de propósito. Sessões `manual_test` existentes precisam ser apagadas antes, e o rollback faz isso.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Passos de preparo errados ou destrutivos (por exemplo, `db:reset` no banco de dev) | Média | Alto | A lista aparece antes do clique, a skill proíbe comandos que apagam dados e o terminal para no primeiro erro |
| Primeira geração falha e não há botão para tentar de novo | Média | Médio | Escolha da operadora. O motivo aparece na aba. Ver Sugestões |
| Porta do app em conflito com o próprio Flow Dev ou com outro worktree | Média | Médio | A skill pede para conferir a porta e usar uma livre na URL |
| Env com valor real copiado para as instruções | Baixa | Alto | Regra explícita na skill. Ver "Sem prova automática" |
| Gatilho por correção dispara em excesso em ciclos longos | Baixa | Baixo | Fila de no máximo um item (REQ-005) |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Base: skill `software-testing`, uma ficha de risco por linha. Ferramentas atuais: Vitest (`packages/api` com `test` e `test:integration` sobre Postgres descartável; `apps/web` com Testing Library) e Playwright (`apps/web/e2e`, porta 3100, runtime roteirizado).

- **Reais:** Postgres nas transições, nos índices de fila e nos gatilhos; sistema de arquivos temporário nos relatórios e no script; leitor real do conjunto de tarefas sobre uma pasta temporária.
- **Dublês:** o `spawn` do lançador (para não abrir o desktop); o relógio; o runtime da sessão (roteirizado, como em Publicação e QA); o `fetch` da espera pela URL.
- **Jornada e2e (uma):** trabalho com tarefas concluídas, sessão roteirizada que grava o relatório, aba pronta e clique em "Abrir para testar", com o lançador dublê gravando a chamada.
- **Sem prova automática:** a qualidade e a correção do roteiro que um modelo real escreve; os passos de preparo funcionarem no projeto real; o GNOME Terminal, o VS Code e o navegador abrindo de verdade; a ausência de valores de env nas instruções. A operadora confere isso no teste manual dela.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | §7.3, REQ-007–008 (parte de validação), REQ-027 | Aceitar URL externa; passo multilinha; bloco duplicado aceito; seção faltando passa | Parser puro | válido com 3 passos; 11 passos → preparo nulo; URL `https://evil.com` → nulo; dois blocos → nulo; sem "Produção" → motivo; 101 KB → motivo |
| V-02 | REQ-001, REQ-009, US-01 cen. 1 e 4, B-01, B-02 | Gerar com tarefas pendentes; não gerar com sessões avulsas; gerar duas vezes | Passo + Postgres + pasta temporária com tarefas | 5/5 concluídas → 1 geração com escolha da origem; 3/5 → nenhuma; conjunto ilegível → nenhuma; dois ticks → 1 linha; com instruções prontas, nova sessão de tarefa assentada depois com 5/5 → nova geração reusando a escolha da primeira; sessão assentada antes da última geração → nada |
| V-03 | REQ-002, REQ-009, US-01 cen. 3 | Execução direta não dispara ou dispara antes do fim | Passo + Postgres | sessão da rota encerrada pelo fim da execução direta → geração `direct_finished`; execução direta refeita e encerrada depois da geração pronta → nova geração |
| V-04 | REQ-004–005, US-03 cen. 1–3, B-10, B-11 | Gatilho sem correção; fila com dois itens; correção antiga dispara | Passo + Postgres (índices reais) | revisão com correção → nova geração; QA sem correção → nada; em curso + 2 gatilhos → 1 `queued`; correção anterior à última geração → nada; sem geração prévia → nada |
| V-05 | REQ-003, REQ-006 | Prompt sem caminho do relatório ou sem spec; escolha errada | Serviço + runtime roteirizado | prompt contém Issue, base, pasta de tarefas e `.flow-spec/teste-manual/<id>.md`; gerações seguintes reusam a escolha da primeira |
| V-06 | REQ-007–008, F3, B-07 | Arquivo de outro id lido; sessão não encerrada; fila não promovida | Passo + Postgres + pasta temporária + runtime roteirizado | relatório válido → `ready`, arquivo apagado, `requestEnd`; sem arquivo → `failed` com motivo; interrupted → `failed`; com `queued` → promovida e lançada |
| V-07 | REQ-021–024, B-05, B-06, NFR-01 | Comando interpolado em shell; browser antes da URL responder; falha sem parar | Lançador com `spawn` e `fetch` dublês + arquivo real do script | argumentos de `gnome-terminal` e `code`; script com "Passo N de M" e parada no erro; URL responde no 3º poll → `xdg-open` uma vez; 180 s sem resposta → nada; `ENOENT` no terminal → TerminalUnavailable; `code` ausente → aviso |
| V-08 | REQ-025–026, §7.1, §18 | Leitora consegue abrir; pasta ausente aceita; comandos vindos do cliente | Controller + Postgres + pasta temporária, lançador dublê | operadora → lançador chamado com os passos do banco; leitora → FORBIDDEN; pasta removida → PRECONDITION_FAILED com a mensagem; sem versão pronta → PRECONDITION_FAILED |
| V-09 | REQ-010–015, §7.2, US-03 cen. 4 | Aba presente sem geração; estado errado; aviso ausente na regeneração | Componentes com dados controlados | sem geração → sem aba; em curso sem versão → texto de espera; pronta → barra com data; em curso com anterior → aviso; falha com anterior → aviso com data; falha sem anterior → texto da próxima correção |
| V-10 | REQ-020, REQ-027–028, B-03, B-04, US-02 cen. 4 | Botão para leitora; botão ativo com pasta ausente; clique duplo | Componentes + hook com cliente dublê | leitora sem botão; `folderAvailable=false` → desabilitado com a mensagem; preparo nulo → aviso e botão; clique → desabilitado até responder; mostra os passos devolvidos |
| V-11 | §9, posição da aba | Aba fora de ordem; aba inicial muda | Componente `OperatorStages` | ordem `… QA · Teste manual · Publicação · Detalhes`; aba inicial igual à de hoje com instruções prontas |
| V-12 | Migration 0066 | Constraint de propósito perde valores atuais; índices não impedem a duplicata | Postgres de teste | insere sessões com cada propósito atual + `manual_test`; segundo `queued` → violação; rollback aplicado e reaplicado |
| V-13 | US-01 cen. 1–2 + US-02 cen. 1 ponta a ponta | Partes não ligadas na tela | UI + API + banco e2e + runtime roteirizado + lançador dublê | operadora conclui a última tarefa → aba "Teste manual" pronta → sub-aba Produção → "Abrir para testar" → mensagem do terminal e chamada gravada com os 3 passos |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test` verde.
- `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` e depois o spec da V-13 com `pnpm --dir apps/web test:e2e <spec>` passando, sem `fixme` nem skip.
- `.claude/skills/manual-test-guide/` idêntica a `.agents/skills/manual-test-guide/`.
- Spec atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma.

- **Q-01 (respondida em 2026-12-09):** refazer a execução depois que já existem instruções gera de novo? Resposta: sim (REQ-009).

## Sugestões fora do escopo

- **S-1:** "Tentar novamente" só quando a geração falhou, com escolha de agente. Evita ficar sem instruções até a próxima correção (Riscos).
- **S-2:** notificação "Instruções de teste prontas" pelos canais da Issue #36.
- **S-3:** detectar outros terminais (`x-terminal-emulator`, `konsole`) além do GNOME Terminal.
- **S-4:** levar a seção Produção para a descrição do PR na Publicação.

## Histórico

- 2026-12-09 — Criação da spec. Decisões da operadora: geração automática pelo agente da última execução, sem botão manual; aba visível só com a execução concluída; terminal que prepara e sobe o app; nova geração ao fim de ciclos com correção; instruções guardadas só no Flow Dev; aba entre QA e Publicação, só leitura.
- 2026-12-09 — Q-01 respondida: execução refeita também gera de novo (REQ-009 e casos em V-02 e V-03).
