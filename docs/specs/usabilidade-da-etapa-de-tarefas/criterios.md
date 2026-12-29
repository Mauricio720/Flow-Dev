# Usabilidade da etapa de Tarefas e da montagem de sessões — Issue #75

Rota: execução direta. Decisões da operadora (2026-12-29):
- tela única, com as tarefas à esquerda e as sessões à direita, sem sub-abas;
- a lista mostra todas as tarefas, cada uma com a sessão em que está;
- a atribuição é por seleção e "Mover para…", além de arrastar; o diálogo "Adicionar tarefas" sai;
- o documento da tarefa abre num painel por cima;
- a ordem errada entre dependências é avisada na hora, sem impedir o movimento;
- os atalhos que refazem sessões pedem confirmação;
- entra a etapa inteira, só na tela.

"/impecable" é a skill `impeccable`, que guia o desenho.

## Critérios de aceite

- **CA-01** (Contexto: tarefas numa aba e sessões em outra): Com um conjunto de tarefas legível, a etapa mostra na mesma tela a lista de tarefas e o "Plano de execução", sem as sub-abas "Tarefas" e "Plano de execução". Em tela larga, as tarefas ficam à esquerda e as sessões à direita. Em tela estreita, as tarefas vêm primeiro e as sessões abaixo.
- **CA-02** (Contexto: "as tarefas sempre ficam embaixo"): Em 1280×720, com 12 tarefas e 4 sessões, a lista de tarefas continua à vista quando a página rola até a última sessão, abaixo da faixa fixa das etapas. Se a lista for mais alta que o espaço livre, ela tem rolagem própria.
- **CA-03** (Objetivo: relação entre tarefas e sessões): A lista mostra todas as tarefas do conjunto, na ordem do manifesto, com número, título, área, dependências, mini-tarefas, status e o lugar no rascunho: "Sessão N" ou "Sem sessão", este em destaque. O lugar muda junto com a montagem, e a tarefa não sai da posição.
- **CA-04** (Objetivo: relação entre tarefas e sessões): Um filtro alterna entre todas as tarefas e só as sem sessão, com a quantidade de cada grupo. Sem nenhuma tarefa solta, o filtro "Sem sessão" mostra uma mensagem no lugar da lista vazia.
- **CA-05** (Objetivo: forma de colocar as tarefas nas sessões): A operadora marca uma ou várias tarefas e usa "Mover para…" para levá-las de uma vez a uma sessão não iniciada, a uma sessão nova ou a "Sem sessão". Depois de mover, a seleção é limpa e uma região de status anuncia o resultado. Mover para uma sessão nova cria uma única sessão, no fim, com todas as marcadas.
- **CA-06** (Contexto: "a forma de arrastar as tarefas é bem ruim"): Arrastar uma tarefa marcada leva todas as marcadas; arrastar uma não marcada leva só ela. Dá para soltar numa sessão não iniciada, em "Nova sessão" ou na lista de tarefas, que tira da sessão. O destino fica destacado enquanto a tarefa está sobre ele, e o destaque some ao sair, soltar ou cancelar.
- **CA-07** (Objetivo: etapa clara): O botão e o diálogo "Adicionar tarefas" deixam de existir. A sessão vazia explica como receber tarefas pelos caminhos novos. "Remover da sessão" continua em cada tarefa da sessão.
- **CA-08** (Regras da Issue #11): Tarefas de uma sessão iniciada não podem ser marcadas, arrastadas nem movidas, e a sessão iniciada não aparece como destino.
- **CA-09** (Objetivo: etapa clara): Clicar numa tarefa ou em "Visão geral" abre o documento num painel por cima, com a leitura em etapas e o texto, como hoje. Esc e "Fechar" fecham o painel, o foco volta a quem o abriu, e a montagem, a seleção e a posição da rolagem ficam como estavam.
- **CA-10** (Liberdade de melhoria: dependências): Quando uma tarefa fica numa sessão anterior à da tarefa de que ela depende, o cartão da sessão dela mostra na hora "A tarefa 02 depende da 01, que está numa sessão posterior.". O movimento não é impedido, o aviso some quando a ordem é corrigida, e salvar continua sendo recusado pelo servidor.
- **CA-11** (Liberdade de melhoria: atalhos): "Todas numa sessão" e "Uma sessão por tarefa" agem direto quando não há sessão não iniciada. Quando há, pedem confirmação dizendo quantas sessões serão refeitas. Cancelar não muda nada.
- **CA-12** (Liberdade de melhoria: cartões): O cartão da sessão mostra agente, modelo e esforço em uma linha, e os campos abrem por uma ação de alterar. "Subir", "Descer", "Remover sessão" e "Começa depois de" ficam recolhidos em opções da sessão. As condições de início, o estado, a conta e as ações de iniciar continuam à vista sem abrir nada.
- **CA-13** (Objetivo: fácil de usar): Toda a montagem funciona só com o teclado: marcar, mover, criar, reordenar e remover sessões, trocar o modelo e abrir e fechar documentos, com foco visível.
- **CA-14** (Objetivo: fácil de usar): Em 390 px de largura não há rolagem horizontal na página, e as tarefas são movidas por "Mover para…", sem depender de arrastar.
- **CA-15** (Permissões): Quem só lê vê a mesma tela, com as tarefas, a sessão de cada uma e o estado do plano, sem seleção, arrastar, atalhos nem outros controles de edição.
- **CA-16** (Estados sem plano): Sem conjunto de tarefas, a etapa mostra o estado vazio atual. Com um conjunto ilegível, mostra o motivo e a lista de arquivos, sem a área de sessões. Se só o plano falhar ao carregar, a lista de tarefas continua à vista e o erro aparece.
- **CA-17** (Comportamento que não muda): Salvar, recarregar, executar, pausar, retomar, iniciar, iniciar mesmo assim, os avisos de tarefas mudadas e de troca de pasta e as regras de ordem, dependência e limites da Issue #11 seguem como hoje. O rascunho não salvo sobrevive à troca de etapa. As sub-abas das outras etapas continuam iguais.

## Testes previstos

- TasksWorkspace.test.tsx: mostra tarefas e plano juntos, sem sub-abas (CA-01)
- TasksWorkspace.test.tsx: mostra todas as tarefas com o lugar no rascunho e o atualiza sem mudar a ordem (CA-03)
- TasksWorkspace.test.tsx: filtra as tarefas sem sessão, com as contagens e a mensagem de filtro vazio (CA-04)
- TasksWorkspace.test.tsx: sem conjunto, com conjunto ilegível e com falha só no plano (CA-16)
- planEditorModel.test.ts: move várias tarefas para uma sessão, para uma nova e para nenhuma, sem tocar nas iniciadas (CA-05, CA-08)
- PlanTaskMove.test.tsx: move três tarefas pelo menu, limpa a seleção e anuncia o resultado (CA-05)
- PlanTaskMove.test.tsx: marca e move só com o teclado (CA-13)
- PlanTaskMove.test.tsx: trava as tarefas de sessão iniciada e não a oferece como destino (CA-08)
- PlanTaskDrag.test.tsx: arrasta o grupo marcado ou só a tarefa não marcada, para sessão, "Nova sessão" e lista (CA-06)
- PlanTaskDrag.test.tsx: destaca o destino e limpa o destaque ao sair, soltar e cancelar (CA-06)
- ExecutionPlanMolds.test.tsx: não oferece "Adicionar tarefas", explica a sessão vazia e remove uma tarefa da sessão (CA-07)
- TasksStage.test.tsx: abre a tarefa e a "Visão geral" no painel, fecha com Esc e devolve o foco, com a seleção mantida (CA-09)
- planConditionsModel.test.ts: aponta cada dependência em sessão posterior e nada quando a ordem está certa (CA-10)
- PlanSessionConditions.test.tsx: mostra e retira o aviso no cartão sem impedir o movimento (CA-10)
- ExecutionPlanEditor.test.tsx: mostra a recusa do servidor ao salvar a ordem errada (CA-10, CA-17)
- PlanShortcuts.test.tsx: age direto sem sessões a refazer, pede confirmação com a quantidade e cancela sem mudar (CA-11)
- PlanSessionCard.test.tsx: recolhe modelo e opções, e mantém condições, estado e ações de início à vista (CA-12)
- ExecutionPlanMolds.test.tsx: reordena e remove sessões só com o teclado (CA-13)
- ExecutionPlanEditorReadOnly.test.tsx: mostra a tela sem controles a quem só lê (CA-15)
- TasksBar.test.tsx: salva pela barra e mantém o rascunho ao trocar de etapa (CA-17)
- TasksBarRun.test.tsx: executa, pausa e retoma como hoje (CA-17)
- e2e work-stage-layout.spec.ts: em 1280×720, com 12 tarefas e 4 sessões, a lista fica à vista na última sessão (CA-01, CA-02)
- e2e work-stage-layout.spec.ts: em 390 px, move tarefas pelo menu sem rolagem horizontal (CA-14)
- e2e plan-run.spec.ts: arrasta três tarefas marcadas de uma vez, move pelo menu, salva e executa o plano (CA-05, CA-06, CA-17)
- e2e manual-test.spec.ts: monta a sessão na tela nova e segue até o Teste manual (CA-17)
- e2e work-documents.spec.ts: abre e fecha o documento de uma tarefa no painel (CA-09)

`task-plan.spec.ts` (V-41) já está como `fixme`. Ele será ajustado à tela nova, mas não conta como verificação.

## Fora do escopo

- Mudanças na API, no banco, nas permissões e no worker de sessões.
- Regras da Issue #11: ordem, dependências, limites e execução automática.
- Salvamento automático do plano.
- Desfazer passo a passo durante a montagem.
- Arrastar por toque no celular.
- Nome próprio para sessões e moldes reutilizáveis entre trabalhos.
- Sub-abas e telas das outras etapas.
