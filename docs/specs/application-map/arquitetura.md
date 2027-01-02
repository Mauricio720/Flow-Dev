# Arquitetura do Application Map

> **Status:** aprovado por Mauricio em 2026-12-30, com a DEC-10 · **Data:** 2026-12-30 · **Origem:** Issue #81 (AM-01)
> **Atualizado em 2026-12-31:** a Issue #88 acrescentou a DEC-11 e a DEC-12 e substituiu a DEC-09.
> **Vale para:** AM-02 a AM-12, em [`issues/`](issues/). As linhas citadas são do commit `36ebd31`.

## Resumo

- O mapa fica no **banco do Flow Dev** e é um só por projeto.
- **Todo membro que lê o projeto edita** o mapa. Criar issue continua só para administradores.
- As revisões são **numeradas por mapa**, e o conflito existe só quando duas pessoas mudam **o mesmo item**.
- A estrutura do mapa **muda só por conversa com IA**, no chat do mapa ou, para uma parte nova, na conversa da issue (DEC-13); arrastar figuras continua disponível.
- Uma issue do GitHub sem alvo **recebe um aviso e nunca é bloqueada**.
- O canvas usa **React Flow 13**.
- O mapa inicial é **gerado por um agente que lê o repositório no GitHub** e grava direto, só com o mapa vazio.
- Ajustes são feitos em um **mini diálogo**, com o chat minimizado; dali também se abre uma issue.

## 1. Inventário dos pontos de integração

A coluna "Tarefa" diz quem usa o ponto. O que cada área exige do mapa vem depois da tabela.

### 1.1 Criação de issues

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/controllers/tasksController.ts:42` | `start` cria a tarefa na primeira mensagem; exige leitura do projeto e administrador | AM-03 |
| `packages/api/src/controllers/tasksController.ts:79` | `requireAuthoredTask` deixa só a pessoa autora, e administradora, mudar o rascunho | AM-03 |
| `packages/api/src/infra/issue-author/issueAuthorPrompt.ts:8` | Monta o prompt do Issue Author com o rascunho e a conversa como dados | AM-03 |
| `packages/api/src/application/services/tasks/draftRules.ts:15` | Schema do rascunho; não tem campo de alvo | AM-03 |
| `packages/api/src/infra/database/schema/tasks/records.ts:52` | Guarda as revisões do rascunho, com número, autoria e data | AM-03 |
| `packages/api/src/infra/database/dao/tasks/drizzleTaskDraftDao.ts:24` | Recusa a gravação com `revision_conflict` quando a versão esperada não é a atual | AM-02, AM-03 |

**Para o mapa:** o alvo nasce no rascunho, e quem o define ali é a pessoa autora.

### 1.2 Publicação de issues

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/controllers/taskPublicationController.ts:22` | `publish` confere a prévia e registra a aprovação | AM-03 |
| `packages/api/src/controllers/taskPublicationController.ts:39` | `resolvePreview` valida o rascunho, na prévia e na publicação | AM-03 |
| `packages/api/src/application/services/tasks/draftRules.ts:28` | `validatePublicationDraft` recusa rascunho sem título, contexto ou objetivo, por campo | AM-03 |
| `packages/api/src/application/services/tasks/draftRules.ts:50` | `renderIssueBody` monta o corpo que vai ao GitHub | AM-03 |
| `packages/api/src/application/services/tasks/draftRules.ts:60` | `previewHash` resume a revisão do rascunho, o título, o corpo, as etiquetas, o destino e quem publica | AM-03 |
| `packages/api/src/controllers/taskPublicationWorkerController.ts:73` | O worker valida o rascunho de novo antes de criar a issue | AM-03 |
| `packages/api/src/infra/database/dao/assigned-issues/publicationBinding.ts:12` | Liga a issue criada à mesma tarefa do rascunho | AM-03 |

**Para o mapa:** a tarefa é a mesma antes e depois de publicar, então um vínculo com ela sobrevive à publicação. O hash da prévia inclui a revisão do rascunho: alvos guardados no rascunho ficam cobertos por ele; guardados fora dele e do corpo, poderiam mudar depois da prévia sem que a publicação percebesse.

### 1.3 Issues que chegam pelo quadro do GitHub

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/infra/github/assignedIssueQueries.ts:6` | Lê os itens do quadro, nascidos ou não no Flow Dev | AM-03 |
| `packages/api/src/application/services/assigned-issues/issueClaimService.ts:21` | `claim` assume a issue atribuída à pessoa | AM-03 |
| `packages/api/src/infra/database/dao/assigned-issues/sourceBinding.ts:32` | Cria a tarefa `imported`, de origem `external` e sem pessoa autora | AM-03 |
| `packages/api/src/infra/database/schema/tasks/sources.ts:7` | Liga a tarefa à issue do GitHub e registra a origem | AM-03 |

**Para o mapa:** essas issues não têm rascunho nem passam por `publish`. A regra está na DEC-08.

### 1.4 Prompts das sessões

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/application/services/terminal/terminalPromptBuilder.ts:6` | Limita o prompt a 20.000 caracteres | AM-04, AM-09 |
| `packages/api/src/application/services/terminal/terminalPromptBuilder.ts:35` | `fitPromptBody` corta o corpo da issue quando falta espaço | AM-04 |
| `packages/api/src/application/services/terminal/terminalPromptBuilder.ts:47` | `buildDefaultPrompt` monta o pedido inicial da spec e da execução direta | AM-04, AM-09 |
| `packages/api/src/infra/planning/planningPrompt.ts:23` | O planejamento monta um prompt próprio com o retrato da issue | AM-04 |
| `packages/api/src/application/services/terminal/taskPlanPrompts.ts:25` | Pedido de execução de uma sessão do plano | AM-04, AM-09 |
| `packages/api/src/application/services/review/reviewPrompts.ts:46` | Pedido inicial da Revisão | AM-04, AM-09 |
| `packages/api/src/application/services/execution-review/executionReviewPrompts.ts:26` | Pedido de revisão da execução direta | AM-04, AM-09 |
| `packages/api/src/application/services/terminal/terminalOpenSteps.ts:21` | Prepara a pasta da sessão, entrega os anexos e grava o prompt | AM-04 |
| `packages/api/src/application/services/terminal/sessionAttachmentDelivery.ts:45` | Grava um arquivo na pasta de anexos da sessão | AM-04 |

**Para o mapa:** cada etapa monta o seu pedido, mas há um ponto único de entrega: o preparo da sessão, por onde todas passam (o planejamento, que não abre sessão, recebe o mesmo texto no prompt). O contexto do mapa entra ali, em `contexto/anexos/mapa-contexto.md`, com o caminho no pedido, como os demais anexos.

### 1.5 Skill Human

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/routers/skillHuman.ts:11` | Expõe o catálogo do projeto | AM-04 |
| `packages/api/src/application/services/skill-human/projectGuideSource.ts:18` | Lê o catálogo da pasta local da própria pessoa; sem pasta válida, devolve o motivo | AM-04 |
| `packages/api/src/application/services/skill-human/guideTypes.ts:3` | Conhece três tipos: instrução, rule e skill | AM-04 |
| `packages/api/src/application/services/skill-human/projectGuideCatalog.ts:32` | Identifica cada item pelo caminho do arquivo | AM-04 |
| `packages/api/src/infra/skill-human/fsGuideFolderReader.ts:14` | Lista os arquivos e confere que estão dentro da pasta | AM-04, AM-05 |

**Para o mapa:** o catálogo não inclui specs, que a AM-04 também quer ligar às entidades. Como ele vem da pasta de cada pessoa, um item ligado por alguém pode não existir na pasta de outra.

### 1.6 Permissões e navegação

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/trpc.ts:38` | `protectedProcedure` exige sessão | AM-02 |
| `packages/api/src/application/services/access/projectAccessService.ts:19` | `requireProject`: administrador vê todo projeto; os demais, só os atribuídos | AM-02 |
| `packages/api/src/application/services/projects/repositoryAccessService.ts:17` | `requireRead` confere o projeto e o acesso ao repositório no GitHub | AM-02 |
| `packages/api/src/application/services/projects/repositoryAccessService.ts:48` | `requireWrite` faz o mesmo e recusa repositório arquivado | AM-02 |
| `packages/api/src/application/services/projects/readAccessGate.ts:11` | Guarda por 10 segundos o resultado da leitura autorizada | AM-02 |
| `packages/api/src/application/services/access/authoringAccessPolicy.ts:12` | `requireAdmin` restringe a criação de issues | AM-03 |
| `packages/api/src/application/services/assigned-issues/workAuthorization.ts:27` | `requireOperate` aceita só quem assumiu a issue | AM-04 |
| `packages/api/src/routers/index.ts:14` | Registra todos os routers | AM-02 |
| `apps/web/src/features/projects/project-shell/components/ShellNav.tsx:11` | Lista os menus do projeto; `adminOnly` esconde o de Issues | AM-02 |
| `apps/web/src/lib/navigation/projectRoutes.ts:7` | Lista as rotas aceitas no retorno do login, com no máximo um segmento depois do menu | AM-02 |

**Para o mapa:** `requireWrite` já é a regra da DEC-06. O endereço de cada nível do mapa precisa caber na expressão de rotas ou ampliá-la.

### 1.7 Pasta local

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/infra/database/schema/projectLocalCheckouts.ts:5` | Registra a pasta por pessoa, projeto e máquina | AM-05, AM-12 |
| `packages/api/src/application/services/projects/verifiedCheckoutReader.ts:27` | `require` devolve a pasta conferida contra o repositório ou o motivo da falha | AM-05 |
| `packages/api/src/application/services/projects/localCheckoutService.ts:12` | A pasta conferida traz caminho, branch e se há mudanças; o commit só vem quando não há branch | AM-05, AM-12 |
| `packages/api/src/application/comprehension/secretMask.ts:8` | Mascara valores com formato de segredo | AM-05 |

**Para o mapa:** a leitura precisa obter o commit lido, porque a conferência atual não o devolve quando há uma branch.

### 1.8 Publicação do trabalho

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/application/services/publication/publicationRules.ts:14` | `publicationBlockReason` decide se a publicação está disponível e por quê | AM-04 |
| `packages/api/src/application/services/publication/publicationStageLoader.ts:30` | Reúne revisão, regressão e sessões para essa decisão | AM-04 |
| `packages/api/src/application/services/publication/publicationService.ts:29` | `start` confere a disponibilidade e abre a sessão de publicação | AM-04 |
| `packages/api/src/application/services/publication/publicationStartChecks.ts:14` | Confere só a pasta e a branch | AM-04 |
| `packages/api/src/application/services/publication/publicationPrompt.ts:11` | Pedido da sessão que faz commits, push e PR | AM-04, AM-10 |
| `packages/api/src/application/services/publication/publicationFinisher.ts:19` | Registra o resultado, com o endereço do PR | AM-04 |
| `packages/api/src/application/services/automation/automationPublicationDecision.ts:4` | Decide se a automação inicia, espera, conclui ou pausa a publicação | AM-04 |

**Para o mapa:** a falta de reconciliação cabe como mais um motivo em `publicationBlockReason`, que a tela já mostra. A automação precisa de um motivo de pausa próprio.

### 1.9 Exclusão da issue

| Ponto | O que faz hoje | Tarefa |
| --- | --- | --- |
| `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts:9` | Lista, em ordem, o que é apagado quando uma issue é excluída | AM-03, AM-04 |

**Para o mapa:** toda tabela nova que aponte para a tarefa precisa entrar nessa lista ou prever a exclusão, senão ela falha.

## 2. Decisões

**Origem:** as decisões DEC-01, DEC-02, DEC-03 e DEC-05 a DEC-09 foram respondidas pela pessoa operadora em 2026-12-30. A DEC-04 foi proposta pelo agente, com base no padrão do repositório, e aceita na aprovação. A DEC-10 veio da Issue #83 e foi confirmada na mesma data. São deduções do agente, aceitas na aprovação: valer a última posição salva (DEC-05), quem pode vincular uma issue do GitHub (DEC-08) e não salvar o mapa no formato da biblioteca (DEC-07).

### DEC-01 — O mapa fica no banco do Flow Dev

- **Escolha:** PostgreSQL, com o schema em Drizzle, como os demais dados dos projetos.
- **Descartado:** *arquivos no repositório*: cada edição viraria commit, cada pessoa veria a versão da sua pasta e os conflitos iriam para o Git. *Banco com exportação para arquivo*: acrescenta uma entrega que nenhuma tarefa pede.
- **Consequência:** o time vê o mesmo mapa, ligado às issues no próprio banco. Em troca, o mapa não acompanha as branches: uma mudança ainda sem merge aparece para todos.

### DEC-02 — Entidades iniciais em conjunto fechado

- **Escolha:** frontend, backend, banco, worker, fila e serviço externo. Um gateway é um backend, diferenciado pelo nome e pela responsabilidade.
- **Descartado:** *gateway como sétimo tipo*: não se comporta de outro modo no mapa. *Tipos livres por projeto*: a leitura do código e os agentes perderiam o significado comum de cada tipo.
- **Consequência:** cada tipo tem figura e regras conhecidas. As tarefas seguintes acrescentam os seus: telas e componentes na AM-06; módulos, rotas, serviços e tabelas na AM-11.

### DEC-03 — Conexões iniciais em conjunto fechado

- **Escolha:** chama, lê, grava, publica, consome e depende de. O protocolo é um dado da conexão, não um tipo.
- **Descartado:** *tipos livres*, pelo mesmo motivo da DEC-02.
- **Consequência:** toda conexão responde "o que a origem faz com o destino", base da análise de impacto da AM-12. "Depende de" serve quando nenhum outro tipo descreve a relação.

### DEC-04 — IDs gerados pelo banco e remoção lógica

- **Escolha:** entidades e conexões recebem um UUID do banco, como as tarefas (`packages/api/src/infra/database/schema/tasks/records.ts:6`). O ID não muda ao mover, renomear ou trocar de pai e não é reutilizado. Remover marca o item como removido.
- **Descartado:** *ID derivado do nome ou do caminho do arquivo*: mudaria ao renomear e quebraria conexões e vínculos. *Apagar a linha*: perderia o histórico e deixaria vínculos antigos sem alvo.
- **Consequência:** reconhecer no código uma entidade já desenhada depende de guardar arquivo e símbolo como referência (AM-05, AM-12), nunca do ID. Toda leitura do mapa precisa ignorar os removidos.

### DEC-05 — Revisões numeradas por mapa, conflito por item

- **Escolha:** cada alteração de entidade ou conexão gera uma revisão numerada do mapa, com autoria, data e o antes e depois do item. A gravação informa a versão do item que a pessoa viu; se ele mudou, é recusada, como os rascunhos já fazem. Mover figuras não gera revisão.
- **Descartado:** *uma versão única para o mapa*: duas pessoas em partes diferentes receberiam conflito. *Cópia completa por revisão*: cresce rápido com centenas de entidades.
- **Consequência:** pessoas editam partes diferentes ao mesmo tempo. Ver o mapa em uma revisão antiga exige refazer as mudanças a partir do registro; a AM-04 e a AM-12 dependem disso. Como posições ficam fora das revisões, vale a última salva, e restaurar o mapa não as restaura.

### DEC-06 — Todo membro que lê o projeto edita o mapa

- **Escolha:** ler o mapa exige `requireRead`; editar exige `requireWrite`, que recusa repositório arquivado. A autoria fica em cada revisão. Criar issue pelo mapa continua só para administradores.
- **Descartado:** *só administradores*: quem opera um trabalho pode não ser administrador e, na AM-04, dependeria de um para publicar. *Administradores e operador do trabalho*: exigiria uma regra de permissão a mais, limitada aos alvos da issue.
- **Consequência:** a proteção contra um erro é o histórico, não a permissão. Até a AM-12, que traz a restauração, desfazer é um novo pedido no chat (DEC-10). A regra vale na API; a tela só acompanha.

### DEC-07 — Canvas com React Flow 13

- **Escolha:** `@xyflow/react` 13 em `apps/web`. A versão 13.1.0 tem licença MIT e aceita React 18 ou mais novo.
- **Descartado:** *tldraw*: exige [chave de licença em produção](https://tldraw.dev/faq) e é voltado a desenho livre. *SVG próprio*: arrastar, zoom, conexão e teclado seriam construídos e mantidos por nós.
- **Consequência:** cada figura é um componente React, o que serve às telas da AM-06. A biblioteca tem opções de foco por teclado e de desenhar só o que está visível. Com a DEC-10, criar e conectar no canvas não são usados. A AM-12 precisa conferir se o desempenho atende à meta. O modelo salvo não usa o formato da biblioteca, para que ela possa ser trocada.

### DEC-08 — Issue do GitHub sem alvo recebe aviso, sem bloqueio

- **Escolha:** o trabalho mostra que a issue não tem alvo e permite vinculá-la a qualquer momento. Sem vínculo, ela é planejada, executada e publicada como hoje, sem reconciliação.
- **Por que a obrigação não a alcança:** a regra da AM-03 vale em `publish`, e essas issues nascem no GitHub e entram já como `imported`.
- **Descartado:** *exigir antes de publicar o trabalho*: pararia a automação até a PR. *Exigir antes de começar*: travaria projetos com mapa incompleto.
- **Consequência:** o mapa pode ficar desatualizado por trabalhos sem vínculo; o aviso torna isso visível. Como a tarefa importada não tem pessoa autora, vincular segue a permissão de editar o mapa (DEC-06), e não a de autoria. Vinculada, a issue passa a valer como as demais na AM-04.

### DEC-09 — Leitura do código com ts-morph

> **Substituída pela DEC-11 em 2026-12-31.** `ts-morph` não é usado nem deve ser instalado. O texto abaixo fica como histórico.

- **Escolha:** `ts-morph` em `packages/api`, instalado só na AM-05. A versão 29.1.1 tem licença MIT.
- **Descartado:** *API do TypeScript direto*: evita a dependência, com mais código próprio para percorrer e resolver símbolos. *oxc-parser*: faz só a análise sintática; ligar símbolos entre arquivos ficaria por nossa conta.
- **Consequência:** dá para seguir importações entre routers, serviços e tabelas sem executar o projeto. A biblioteca traz o próprio TypeScript (6.0 nessa versão), separado do 5.9 do monorepo; a AM-05 precisa conferir que os arquivos são lidos igual.

### DEC-10 — A estrutura do mapa muda só pelo chat com IA

- **Escolha:** criar, conectar, renomear, editar e remover são pedidos feitos em um chat do mapa. A IA propõe operações, e o servidor as confere e grava direto; só remover uma entidade pede confirmação. O canvas e o inspetor não editam a estrutura, e a pessoa ainda arrasta figuras.
- **Descartado:** *edição manual no canvas e no inspetor*, prevista no texto original da AM-02: quem pediu quer alterar o mapa somente pela IA. *Aprovar cada mudança antes de gravar*: acrescentaria um passo a todo pedido.
- **Consequência:** alterar o mapa depende de um agente logado na máquina da pessoa; sem ele, a pessoa só vê o mapa e arrasta figuras. As tarefas que supõem edição manual (AM-03, AM-04 e AM-12) precisam ser revistas antes de virar issues. Os detalhes estão na [spec da AM-02](../mapa-de-system-design/spec.md).

### DEC-11 — O mapa inicial é gerado por um agente que lê o projeto

- **Escolha:** com o mapa sem entidades ativas, o botão "Montar mapa do projeto" envia um pedido ao agente "System Design", na máquina de quem pediu. Ele lê a branch padrão no GitHub, presa a um commit, com o acesso de quem pediu, por duas ferramentas de consulta (`searchProject` e `readProjectFile`). Grava direto as partes, as conexões e um nível interno de módulos.
- **Descartado:** *análise estática com ts-morph sobre a pasta local, com tela de revisão*, prevista na DEC-09 e na AM-05 para a primeira importação: a leitura pelo agente não depende de linguagem nem da pasta de cada pessoa. A revisão item a item fica para atualizar um mapa que já tem itens (AM-05).
- **Regras:**
  - Entidade com referência a um arquivo existente no commit lido entra como "Identificado"; sem ela, como "Inferido".
  - Arquivos e pastas iniciados por ponto e arquivos de chave não são entregues ao agente; valores com formato de segredo são mascarados. Nada é executado.
  - A leitura aceita mais de 60 mudanças, dentro dos limites de 300 entidades e 600 conexões; os demais pedidos seguem limitados a 60.
  - A leitura vai só até o primeiro nível interno. Se o mapa ganhar uma entidade enquanto ela roda, nada é gravado.
  - Sem código de aplicação no repositório, o mapa continua vazio, com aviso.
- **Consequência:** o projeto existente ganha um mapa sem desenho manual. A qualidade depende do agente. Os módulos usam os mesmos seis tipos da DEC-02. O commit lido não é guardado, e o mapa não se atualiza sozinho.

### DEC-12 — Ajuste em mini diálogo, com issue a partir do mapa

- **Escolha:** o chat abre minimizado. O botão "Ajustar" abre um mini diálogo com o nível e o item selecionado, que mostra andamento, resultado, perguntas e confirmações. Nele, "Criar issue", só para administradores, abre a conversa da issue em um painel sobre o mapa, com a mensagem preenchida com o ajuste, o nível, o item e as referências a código.
- **Fora:** gravar o vínculo entre a issue e a entidade, listar issues no inspetor e exigir alvo continuam na AM-03.
- **Consequência:** a AM-03 parte desse painel, sem criar outra entrada para abrir issue.

### Situação da Issue #88

Entrou na `main` pelo PR #89, com a leitura no backend e a tela. Os critérios estão em `docs/specs/mapa-inicial-e-ajustes/criterios.md`. Antes de começar uma tarefa seguinte, confira no código o que foi entregue.

| Ponto | O que faz | Tarefa |
| --- | --- | --- |
| `packages/api/src/infra/application-map/projectReadingGateway.ts` | Lê a árvore do commit e roda o agente com as ferramentas de consulta | AM-05, AM-12 |
| `packages/api/src/infra/application-map/projectReadingContext.ts` | Limita as consultas, filtra caminhos e mascara segredos | AM-05, AM-11 |
| `packages/api/src/infra/github/projectTreeReader.ts` | Obtém o commit da branch padrão e a lista de arquivos | AM-05, AM-12 |
| `packages/api/src/application/application-map/projectReadingRules.ts` | Define o estado pela prova, a ordem de criação e a profundidade | AM-05, AM-11 |
| `packages/api/resources/agents/system-design/reading.md` | Instruções do agente de leitura | AM-05, AM-11 |

### DEC-13 — A conversa da issue também muda a estrutura do mapa

- **Escolha:** amplia a DEC-10. Na conversa da issue, o Issue Author pode propor uma entidade que ainda não está no mapa. A proposta fica só no rascunho até o aceite da pessoa autora, que a grava como Planejado com as mesmas regras e a mesma escrita do chat do mapa. Vem da DEC-03 da [spec de issues vinculadas ao mapa](../issues-vinculadas-ao-mapa/spec.md).
- **Descartado:** *formulário no seletor de alvos*: contraria a DEC-10. *Gravar ao gerar o rascunho*: encheria o mapa de partes que ninguém confirmou. *Gravar só ao publicar*: a recusa do mapa apareceria no pior momento.
- **Consequência:** um rascunho abandonado pode deixar uma entidade planejada no mapa, que pode ser removida pelo chat do mapa. Escolher, trocar ou tirar um alvo ou vínculo não muda a estrutura.

### DEC-14 — A reconciliação antes de publicar também muda o mapa

- **Escolha:** amplia a DEC-10. Depois da Regressão aprovada ou aceita, um agente propõe a atualização dos alvos da issue. É mais um caminho por conversa com IA, e a mudança é confirmada antes do merge: aceitar só registra a decisão, e concluir aplica tudo em uma transação, em nome de quem concluiu. Vem da DEC-06 da [spec do mapa no ciclo do trabalho](../mapa-no-ciclo-do-trabalho/spec.md).
- **Descartado:** *gravar a cada aceite*: trocar de ideia exigiria desfazer no mapa, e um trabalho abandonado deixaria metade das mudanças.
- **Consequência:** um trabalho com vínculo só é publicado depois da conclusão, e cada revisão do mapa gravada por ela guarda a issue de origem.

## 3. Efeito nas tarefas seguintes

| Tarefa | O que mudou no texto | Decisão |
| --- | --- | --- |
| AM-02 | Permissão decidida; tipos de conexão listados; gateway desenhado como backend; conflito por item; mover não gera revisão; biblioteca do canvas; rotas de vários níveis; edição só pelo chat com IA, na Issue #83 | DEC-02, 03, 05, 06, 07, 10 |
| AM-03 | Aviso sem bloqueio para issue do GitHub; quem pode vincular; exclusão da issue e hash da prévia no contexto | DEC-06, 08 |
| AM-04 | Issue do GitHub sem vínculo não pede reconciliação; ponto certo do bloqueio; specs fora do catálogo da Skill Human; revisão antiga refeita do registro | DEC-05, 08 |
| AM-03 | "Criar issue" pelo mapa já vem da Issue #88; falta gravar o vínculo, listar e exigir o alvo | DEC-12 |
| AM-04 | Entidades lidas já trazem referências a código | DEC-11 |
| AM-05 | Deixa de fazer a primeira importação: atualiza mapa com itens, reaproveitando a leitura por agente, com revisão; sem ts-morph nem pasta local | DEC-11 |
| AM-06 | A leitura pode já ter criado módulos dentro do Frontend | DEC-11 |
| AM-11 | Tabelas e nós vêm da leitura por agente, não de análise estática | DEC-11 |
| AM-12 | A sincronização precisa passar a guardar o commit lido | DEC-11 |
| AM-06 | Telas e componentes entram como tipos novos; posição da tela não gera revisão | DEC-02, 05 |
| AM-11 | Os nós de Backend e banco entram como tipos novos | DEC-02 |
| AM-12 | Restaurar não traz posições antigas; conflito por item | DEC-05 |
| AM-07, AM-08, AM-09, AM-10 | Nada: nenhuma decisão contraria o texto | — |

As perguntas próprias de cada tarefa continuam nela, em "Considerações de produto".

## 4. Aprovação

Aprovado por Mauricio em 2026-12-30, na revisão da Issue #83, incluindo a DEC-04, as deduções listadas no início da seção 2 e a DEC-10. A AM-02 está liberada para começar.
