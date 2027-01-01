# Spec: Issues vinculadas ao mapa, com alvo obrigatório nas novas

> **Status:** Em revisão · **Data:** 2026-12-31 · **Nível:** L4 ancorada · **Origem:** Issue #90 (AM-03), rota PRD
> **Contexto lido:** `docs/specs/application-map/arquitetura.md` e AM-04; specs das Issues #83 e #88; rascunho, publicação e worker em `packages/api/src/{application/services/tasks,controllers,infra/database/dao/tasks}`; Issue Author em `infra/issue-author`; mapa em `application/application-map` e `infra/database/dao/application-map`; exclusão em `dao/issue-deletion`; telas em `apps/web/src/features/{application-map,issues}`.

## Resumo para revisão

- **O que muda:** cada issue passa a dizer quais partes do mapa ela cria, altera, remove ou investiga. O Issue Author sugere os alvos pela conversa, e a pessoa ajusta no rascunho. Se o projeto tem mapa, uma issue nova só é publicada com pelo menos um alvo. O mapa lista as issues de cada item, e o trabalho lista os itens de cada issue.
- **Por quê:** hoje nada liga uma issue ao mapa, nem quando ela nasce dele. A AM-04 precisa desse vínculo para dar contexto aos agentes.
- **Decisões principais:** alvos dentro do rascunho versionado (DEC-01); vínculos gravados junto com o registro da publicação (DEC-02); entidade nova proposta pela IA e gravada com um clique (DEC-03); regra conferida em três pontos do servidor (DEC-04).
- **Riscos principais:** falhar ao gravar vínculos depois de a issue já existir no GitHub (a gravação não depende do estado atual do mapa); a IA sugerir o alvo errado (tudo é editável antes de publicar).
- **Como vamos verificar:** regras em testes estreitos, gravação e concorrência com PostgreSQL real e três jornadas no navegador.
- **Pendências:** nenhuma pergunta aberta. As premissas que você ainda não confirmou estão em §11.

---

# Parte 1 — Produto

## 1. Contexto e problema

A ação "Criar issue" do diálogo "Ajustar" leva o nível e o item apenas como texto. Nada fica gravado: quem abre uma entidade não sabe o que está planejado para ela, e quem abre uma issue precisa deduzir quais partes ela toca.

**Termos.** *Item*: entidade ou conexão do mapa. *Alvo*: item que o rascunho aponta, com operação e intenção. *Vínculo*: o alvo de uma issue já publicada ou importada. *Operação*: criar, alterar, remover ou investigar. *Intenção*: o que será feito naquele item, em uma frase. *Revisão base*: a revisão do mapa em que o alvo foi escolhido. *Proposta de entidade*: parte que ainda não existe no mapa, sugerida pelo Issue Author. *Mapa com itens*: mapa com pelo menos uma entidade não removida.

## 2. Usuários e papéis

- **Autora da issue** (administradora): conversa com o Issue Author, revisa os alvos e publica.
- **Membro que edita o mapa:** ajusta vínculos de issues publicadas e importadas.
- **Membro que só lê:** navega entre issues e itens.

## 3. Objetivos

- **G1:** saber quais partes do sistema cada issue afeta e o que será feito em cada uma.
- **G2:** ir da issue ao item e do item à issue, vendo o estado de cada um.
- **G3:** garantir que issues novas de projetos com mapa tenham alvo, sem criar trabalho manual.
- **G4:** planejar uma parte que ainda não existe e abrir a issue que a cria.
- **G5:** vincular quando quiser as issues que já existem ou vêm do GitHub.

## 4. Fora de escopo

- **Entregar o mapa aos agentes de planejamento e execução:** é a AM-04. Aqui eles veem os alvos só pelo texto da issue.
- **Mudar o estado do item quando a issue termina:** nenhuma tarefa concluída altera o mapa nesta entrega.
- **Declarar entidade por formulário:** decidido que a estrutura só muda por conversa com IA.
- **Pedir análise à IA sem abrir issue:** excluído pela Issue.
- **Atualizar o texto no GitHub quando um vínculo muda:** decidido que o texto publicado não é reescrito.
- **Ligar ou desligar a regra por projeto:** a existência do mapa já decide.
- **Histórico completo de um vínculo:** ficam só quem criou, quem mudou por último e quando.

## 5. Histórias de usuário

### US-01 — Publicar com os alvos certos (P1)
Como autora, quero que o Issue Author identifique as partes afetadas, para cumprir a regra sem preencher nada.
- **Por que P1:** é a regra e o que a torna leve.
- **Teste independente:** com um mapa pronto, gerar um rascunho, ajustar os alvos e publicar.
- **Cenários de aceite:**
  1. **Dado** o mapa com "API" e "Banco", **quando** Ana descreve "guardar o cupom do pedido e devolvê-lo na API", **então** o rascunho traz os dois alvos com operação "Alterar" e uma intenção para cada um.
  2. **Dado** um rascunho sem alvo nesse projeto, **quando** Ana tenta publicar, **então** a publicação é recusada, nada é criado no GitHub e a tela diz que falta um alvo no mapa.
  3. **Dado** esse rascunho, **quando** Ana busca "ban", escolhe "Banco" e salva, **então** ela pode publicar, e a issue no GitHub traz a seção "Alvos no mapa" com o "Banco".
  4. **Dado** um projeto com mapa vazio, **quando** Ana publica sem alvo, **então** a issue é criada; antes disso, o rascunho avisou que não há mapa e ofereceu "Montar mapa do projeto".

### US-02 — Criar a issue a partir do mapa (P1)
Como administradora, quero abrir uma issue sobre o item selecionado, para não explicar de novo onde é a mudança.
- **Teste independente:** selecionar um item, criar a issue e conferir o alvo no primeiro rascunho.
- **Cenários de aceite:**
  1. **Dado** "Pedidos" (Identificado) selecionado, **quando** Ana aciona "Ajustar" e "Criar issue", **então** o painel mostra "Pedidos · Alterar" antes do envio, e o primeiro rascunho tem esse alvo.
  2. **Dado** "Cupons" (Planejado), criado pelo chat do mapa, **quando** Ana cria a issue por ele, **então** a operação é "Criar", e a issue pode ser publicada.
  3. **Dado** a conexão "API → Banco" selecionada, **quando** Ana cria a issue, **então** o alvo é a conexão.
  4. **Dado** Bruno, que não é administrador, **quando** ele abre "Ajustar", **então** não vê "Criar issue".

### US-03 — Planejar uma parte nova pela conversa (P1)
Como autora, quero que o Issue Author proponha a parte que falta, para não sair da conversa.
- **Teste independente:** aceitar uma proposta e encontrar a entidade no mapa.
- **Cenários de aceite:**
  1. **Dado** um mapa sem nada sobre notificações, **quando** Ana pede "avisar o cliente por e-mail", **então** o rascunho propõe "Notificações", com tipo e lugar, e o mapa continua igual.
  2. **Dado** a proposta, **quando** Ana aceita, **então** "Notificações" aparece no mapa como Planejado e vira alvo com operação "Criar".
  3. **Dado** a proposta, **quando** Ana recusa, **então** ela sai do rascunho e nada entra no mapa.
  4. **Dado** que a entidade onde ela ficaria foi removida, **quando** Ana aceita, **então** nada é gravado e a tela explica o motivo.

### US-04 — Navegar entre issues e mapa (P1)
Como membro, quero ver as issues de um item e os itens de uma issue, para entender o que está em andamento.
- **Teste independente:** com vínculos prontos, ir do item à issue e voltar.
- **Cenários de aceite:**
  1. **Dado** a issue #12 em execução com o alvo "Banco", **quando** Bruno seleciona "Banco", **então** o inspetor lista a #12, a operação, o andamento e um link para o trabalho.
  2. **Dado** o trabalho da #12, **quando** Bruno aciona "Banco", **então** o mapa abre no nível certo, com "Banco" selecionado.
  3. **Dado** que "Banco" foi removido do mapa, **quando** Bruno abre a #12, **então** o vínculo continua lá como "Removido", sem link.

### US-05 — Vincular issues existentes (P2)
Como membro que edita o mapa, quero vincular issues antigas ou vindas do GitHub, para o mapa ficar completo aos poucos.
- **Teste independente:** vincular uma issue importada e vê-la no inspetor.
- **Cenários de aceite:**
  1. **Dado** a #7, vinda do GitHub e sem vínculo, em um projeto com mapa, **quando** alguém abre o trabalho, **então** vê o aviso, e todas as etapas continuam disponíveis.
  2. **Dado** esse aviso, **quando** Bruno vincula "API" com a operação "Investigar", **então** o aviso some, e o vínculo mostra Bruno e a data.
  3. **Dado** Carla, que só lê, **quando** ela abre a #7, **então** vê o aviso sem a ação de vincular.
  4. **Dado** a #12, publicada com um só alvo, **quando** Bruno tenta tirá-lo, **então** a remoção é recusada, com a orientação de adicionar outro antes.

## 6. Requisitos funcionais

**Alvos no rascunho**
- **REQ-001** (US-01): O rascunho DEVE aceitar de 0 a 20 alvos, cada um com item, operação, intenção e revisão base.
- **REQ-002** (US-01): O seletor DEVE buscar itens não removidos por nome, tipo e tecnologia, sem diferenciar maiúsculas ou acentos, e mostrar o caminho de cada resultado.
- **REQ-003** (US-01): A autora DEVE poder adicionar e tirar alvos e mudar a operação e a intenção de cada um.
- **REQ-004** (US-01): SE a busca não encontrar nada, ENTÃO o seletor DEVE dizer isso e orientar a descrever a parte nova na conversa.

**Sugestão pelo Issue Author**
- **REQ-005** (US-01): ENQUANTO o mapa tiver itens, o Issue Author DEVE receber o índice do mapa e sugerir os alvos no rascunho, sem pedir confirmação extra.
- **REQ-006** (US-03): SE a parte afetada não estiver no mapa, ENTÃO o Issue Author DEVE propor uma entidade com nome, tipo e lugar, sem gravá-la.
- **REQ-007** (US-03): QUANDO a autora aceitar a proposta, o sistema DEVE gravar a entidade como Planejado e trocar a proposta por um alvo com operação "Criar", em um só passo.
- **REQ-008** (US-03): SE o mapa não aceitar a entidade ou o rascunho tiver mudado, ENTÃO o sistema DEVE manter mapa e rascunho como estavam e mostrar o motivo.
- **REQ-009** (US-03): QUANDO a autora recusar a proposta, o sistema DEVE tirá-la do rascunho sem alterar o mapa.
- **REQ-010** (US-01): SE uma sugestão apontar um item que não existe ou foi removido, ENTÃO o sistema DEVE descartar só essa sugestão e manter o resto do rascunho.
- **REQ-011** (US-01): QUANDO um refinamento mudar os alvos, o sistema DEVE apresentar a mudança como um campo a aplicar ou descartar, igual aos demais.

**Criar pelo mapa**
- **REQ-012** (US-02): QUANDO a pessoa abrir "Criar issue" com uma entidade ou conexão selecionada, o painel DEVE mostrar o alvo e a operação antes do envio.
- **REQ-013** (US-02): QUANDO a conversa começar pelo mapa, o sistema DEVE guardar o item de origem e entregá-lo ao Issue Author com seus dados.
- **REQ-014** (US-02): SE o primeiro rascunho vier sem o item de origem, ENTÃO o sistema DEVE incluí-lo.

**Alvo obrigatório**
- **REQ-015** (US-01): SE a regra valer para o rascunho (BR-01) e ele não tiver alvo válido, ENTÃO o sistema DEVE recusar a publicação, por qualquer caminho, sem criar nada no GitHub.
- **REQ-016** (US-01): ENQUANTO faltar alvo, a revisão do rascunho DEVE dizer o que falta e levar ao seletor.
- **REQ-017** (US-01): SE um alvo tiver sido removido do mapa antes da publicação, ENTÃO o sistema DEVE recusá-la e indicar qual alvo tirar ou trocar.
- **REQ-018** (US-01): ENQUANTO o mapa não tiver itens, o rascunho DEVE avisar e oferecer "Montar mapa do projeto", sem impedir a publicação.
- **REQ-019** (US-01): QUANDO houver alvos, o texto publicado DEVE trazer a seção "Alvos no mapa", com operação, nome, tipo e intenção de cada um.

**Vínculos**
- **REQ-020** (US-04): QUANDO a issue for criada no GitHub, o sistema DEVE gravar um vínculo para cada alvo da versão aprovada, inclusive quando a criação só for confirmada depois.
- **REQ-021** (US-04): O trabalho DEVE listar os vínculos com operação, intenção, estado do item no mapa, revisão base, autoria, data e link para o item.
- **REQ-022** (US-04): O inspetor DEVE listar as issues publicadas ou importadas ligadas ao item, da mais recente para a mais antiga, 20 por vez, com número, título, operação, andamento e link.
- **REQ-023** (US-04): QUANDO a pessoa abrir um item a partir da issue, o mapa DEVE abrir no nível que o contém, com ele selecionado.
- **REQ-024** (US-04): SE o item vinculado for removido do mapa, ENTÃO o sistema DEVE manter o vínculo e mostrá-lo como "Removido", sem link.
- **REQ-025** (US-05): Quem edita o mapa DEVE poder adicionar, alterar e tirar vínculos de qualquer issue publicada ou importada, a qualquer momento.
- **REQ-026** (US-05): SE a issue foi publicada com alvo e a remoção a deixaria sem nenhum, ENTÃO o sistema DEVE recusá-la.
- **REQ-027** (US-05): SE outra pessoa tiver mudado o mesmo vínculo, ENTÃO o sistema DEVE recusar a segunda mudança e mostrar o valor atual.
- **REQ-028** (US-05): ENQUANTO uma issue importada não tiver vínculo e o mapa tiver itens, o trabalho DEVE mostrar um aviso que não bloqueia nenhuma etapa.
- **REQ-029** (US-04): QUANDO uma issue for excluída pelo Flow Dev, o sistema DEVE apagar os vínculos dela e manter os itens no mapa.

## 7. Regras de negócio

- **BR-01 — Quando o alvo é obrigatório.** Quando as duas condições valem: o mapa tinha itens no início da conversa e ainda tem itens na publicação. Conversas iniciadas antes desta entrega, ou com o mapa vazio, nunca passam a exigir alvo.
- **BR-02 — Alvo válido.** Item do mapa do projeto e não removido, em qualquer estado, inclusive Planejado. Proposta de entidade sem decisão não conta, não vai para o texto publicado e não impede a publicação se houver outro alvo válido.
- **BR-03 — Operação inicial.** "Criar" se a entidade está Planejada; "Alterar" nos demais casos, inclusive conexões. O Issue Author pode trocá-la quando o texto pedir remoção ou investigação, e a autora pode mudá-la.
- **BR-04 — Um alvo por item.** O mesmo item não se repete na mesma issue.
- **BR-05 — Intenção.** Obrigatória, com até 500 caracteres. No seletor, começa com o título da issue.
- **BR-06 — Revisão base.** É a revisão do mapa no momento em que o alvo entrou; mudar operação ou intenção não a altera.
- **BR-07 — Estado mostrado.** Do item: Planejado, Identificado, Inferido, Divergente ou Removido. Da issue: a etapa e a situação que a lista "Em andamento" mostra; sem ninguém responsável, "Sem responsável". O GitHub não é consultado.
- **BR-08 — Só vínculos diretos.** O inspetor não soma as issues dos itens de dentro.
- **BR-09 — Rascunho abandonado.** A entidade aceita continua no mapa como Planejado e pode ser removida pelo chat do mapa.

**Permissões**

| Ação | Só lê | Edita o mapa | Administradora | Autora (administradora) |
|---|---|---|---|---|
| Ver vínculos e issues do item | sim | sim | sim | sim |
| Mudar vínculos de issue publicada ou importada | não | sim | só se edita o mapa | só se edita o mapa |
| "Criar issue" pelo mapa | não | não | sim | sim |
| Mudar alvos do rascunho e publicar | não | não | não | sim |
| Aceitar proposta de entidade | não | não | não | só se também edita o mapa |

Em repositório arquivado, tudo fica só para leitura.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | A conversa começa com o nível aberto, sem item ou com conexões agrupadas selecionadas | Não há item de origem; a IA sugere os alvos | REQ-012 |
| B-02 | O item de origem é removido antes do primeiro rascunho | Ele não é incluído; valem as sugestões da IA | REQ-014 |
| B-03 | O mapa não carrega na revisão do rascunho | O seletor mostra o erro com "Tentar de novo"; os alvos já escolhidos continuam visíveis | REQ-002 |
| B-04 | A autora aceita a proposta com edições não salvas | O botão fica desabilitado e pede para salvar antes | REQ-007 |
| B-05 | Dois cliques, ou nova tentativa, ao aceitar a mesma proposta | Uma só entidade é criada | REQ-007 |
| B-06 | O mapa já tem 300 entidades | A proposta é recusada com o limite na mensagem | REQ-008 |
| B-07 | O item é removido depois da aprovação e antes do envio ao GitHub | A publicação falha com o motivo de REQ-017 e o rascunho volta a ser editável | REQ-017 |
| B-08 | O item é removido depois do envio ao GitHub | O vínculo é gravado e aparece como "Removido" | REQ-020 |
| B-09 | O item muda de nome depois de escolhido | O texto publicado usa o nome da revisão base; as telas mostram o nome atual | REQ-019 |
| B-10 | Nome ou intenção contém marcação ou @menção | Aparece como texto, sem notificar ninguém nem quebrar a seção | REQ-019 |
| B-11 | A lista de issues ou de vínculos falha ao carregar | Mostra o erro com "Tentar de novo"; o resto da tela funciona | REQ-021, REQ-022 |
| B-12 | O item não tem issue ligada | O inspetor diz "Nenhuma issue ligada a este item" | REQ-022 |
| B-13 | O texto do mapa ou da conversa tenta dar instruções à IA | É tratado como dado; nada é gravado no mapa sem o aceite | REQ-006 |

## 9. Comportamento que não muda

- QUANDO um rascunho anterior à regra for editado ou publicado sem alvo, o sistema DEVE CONTINUAR A aceitá-lo e a gerar o mesmo texto de hoje.
- QUANDO uma issue não tiver vínculo, o sistema DEVE CONTINUAR A planejá-la, executá-la e publicá-la como hoje.
- QUANDO a conversa começar pela tela de Issues, o sistema DEVE CONTINUAR A usar o mesmo formulário e o mesmo envio.
- QUANDO "Criar issue" abrir pelo mapa, o sistema DEVE CONTINUAR A preencher a mensagem com ajuste, nível, item e referências a código.
- QUANDO alguém mudar o mapa pelo chat ou pela leitura do projeto, o sistema DEVE CONTINUAR A seguir as mesmas regras, limites e histórico.
- O canvas e o inspetor DEVEM CONTINUAR sem editar a estrutura do mapa.

## 10. Requisitos não funcionais

- **NFR-01** (desempenho): com 300 entidades e 600 conexões, a busca responde em até 100 ms por tecla; com 1.000 vínculos no projeto, a primeira página do inspetor sai em até 300 ms no servidor.
- **NFR-02** (custo de IA): nenhuma chamada de IA além das que a conversa da issue já faz.
- **NFR-03** (acessibilidade): seletor, proposta e listas funcionam só pelo teclado; resultados da busca e recusas são anunciados; operação e estado têm texto, não só cor.
- **NFR-04** (privacidade): registros de execução não trazem nomes, intenções nem texto da conversa.

## 11. Premissas e dependências

As respostas de 2026-12-31 já estão nas regras acima. **Premissas minhas, para confirmar na revisão:**
- **P-01:** conversa iniciada com o mapa vazio não passa a exigir alvo se o mapa for montado depois (BR-01).
- **P-02:** alvo removido bloqueia a publicação até ser tirado ou trocado, mesmo que haja outro válido (REQ-017). Sem isso, o texto citaria uma parte que não existe.
- **P-03:** com o mapa vazio, o Issue Author não propõe entidades. Aceitar uma faria "Montar mapa do projeto" desaparecer, pois a leitura só funciona em mapa vazio.
- **P-04:** issues antigas do Flow Dev podem ser vinculadas, mas o aviso aparece só nas vindas do GitHub, como diz a Issue.
- **P-05:** os limites de 20 alvos e 500 caracteres.

**Dependências:** mapa (Issue #83) e "Criar issue" pelo mapa (Issue #88), ambos já nesta base.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

Os alvos são um campo novo do rascunho versionado. Quando a issue é criada, a transação que registra a publicação copia os alvos da revisão aprovada para uma tabela de vínculos, que passa a ser a fonte das telas e da AM-04.

```mermaid
flowchart LR
  Mapa["Criar issue pelo mapa"] -->|item de origem| Conversa
  Conversa -->|índice do mapa| IA["Issue Author"]
  IA -->|alvos e propostas| Rascunho
  Rascunho -->|aceitar proposta| Entidades["Entidades do mapa"]
  Rascunho -->|prévia, publish e worker conferem a regra| GitHub
  GitHub -->|issue criada| Vinculos["task_map_links"]
  Vinculos --> Inspetor
  Vinculos --> Trabalho
```

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `issueDraftSchema`, `renderIssueBody`, `draftMerge` | Campo `mapTargets`, seção no corpo e caminho editável | `application/services/tasks/` | Alterado |
| Regras de alvo | Obrigação, validade, operação inicial, resolução de apelidos e inclusão da origem (funções puras) | `application/services/map-links/` | Novo |
| `MapTargetGuard` | Lê o mapa e aplica BR-01 e BR-02 antes de publicar | `application/services/map-links/` | Novo |
| `MapLinkService` | Listar, adicionar, alterar e tirar vínculos | `application/services/map-links/` | Novo |
| `MapEntityAcceptanceService` | Gravar a proposta aceita e a nova revisão do rascunho | `application/services/map-links/` | Novo |
| DAOs de vínculo e de aceite | Transações, travas, versão e paginação | `infra/database/dao/map-links/` | Novo |
| `recordCreated` | Copiar os alvos para os vínculos | `infra/database/dao/tasks/taskPublicationState.ts` | Alterado |
| Issue Author | Índice no prompt, saída com apelidos (`alias`, `parentAlias`), alvos e propostas, instruções | `infra/issue-author/`, `resources/agents/issue-author/` | Alterado |
| `TaskWorkerController` | Resolver apelidos e incluir a origem antes de salvar o rascunho | `controllers/` | Alterado |
| `TaskPublicationController`, `TaskPublicationWorkerController` | Chamar `MapTargetGuard` | `controllers/` | Alterado |
| Controller e router `mapLinks` | Fronteira tRPC dos vínculos | `controllers/`, `routers/`, `schemas/` | Novo |
| `CLEANUP_STEPS` | Apagar `task_map_links` antes de `tasks` | `dao/issue-deletion/deletionPurge.ts` | Alterado |
| `features/issues/map-targets` | Seletor, linha de alvo e textos, usados no rascunho e no trabalho | `apps/web/src/` | Novo |
| Compositor de issue | Seção "Alvos no mapa", proposta, bloqueio e aviso de mapa vazio | `features/issues/issue-composer/` | Alterado |
| Trabalho | Aviso em `WorkDetail` e seção em `WorkDetailsTab` | `features/issues/assigned-work/` | Alterado |
| Mapa | Origem no painel, issues no inspetor e seleção pelo endereço | `features/application-map/` | Alterado |

## 14. Modelo de dados

Migration só aditiva, com rollback e registro no journal. **Números: 0082** (tabela e colunas) e **0083** (ação `acceptMapEntity` no check de `task_command_receipts`). O 0081 já está em uso na branch `ajuste-rapido`; antes de criar, confira de novo o número e o `when` do journal.

**`task_map_links`**

| Campo | Regra |
|---|---|
| `task_id` | FK para `tasks` |
| `map_id`, `entity_id`, `connection_id` | FKs compostas `(map_id, entity_id)` e `(map_id, connection_id)`; check de exatamente um dos dois itens |
| `operation` | check: `create`, `change`, `remove`, `investigate` |
| `intent` | check de 1 a 500 caracteres |
| `base_revision` | inteiro ≥ 0 |
| `version` | começa em 1, para REQ-027 |
| `created_by_user_id`, `updated_by_user_id`, `created_at`, `updated_at` | autoria e datas |

- Únicos parciais `(task_id, entity_id)` e `(task_id, connection_id)` (BR-04).
- Índices `(entity_id, created_at, id)` e `(connection_id, created_at, id)` para o inspetor.
- A remoção no mapa é lógica (DEC-04 da arquitetura), então as FKs continuam válidas.

**`tasks`** ganha:
- `requires_map_target boolean not null default false`: calculado no `start`. As linhas existentes ficam `false`, o que mantém os rascunhos antigos fora da regra.
- `map_origin jsonb` nulo: `{ kind, itemId, operation, baseRevision }`, calculado no servidor.

**Rascunho.** `mapTargets` entra com padrão `[]`; revisões antigas são lidas sem conversão. Formato em §15.

## 15. Interfaces e contratos

**Alvo no rascunho**

```ts
type MapOperation = "create" | "change" | "remove" | "investigate";
type LinkedTarget = {
  kind: "entity" | "connection"; itemId: string;
  operation: MapOperation; intent: string;
  baseRevision: number; name: string; type: string;
};
type ProposedEntity = {
  kind: "new_entity"; proposalId: string; intent: string;
  name: string; type: EntityType; parentId: string | null;
  technology: string | null; responsibility: string | null;
};
type MapTarget = LinkedTarget | ProposedEntity;
```

- O cliente envia só item, operação e intenção. O servidor preenche `baseRevision`, `name` e `type` ao incluir o alvo e os preserva depois.
- `saveDraft` recusa item de outro projeto e item novo já removido, mas aceita manter um alvo que foi removido depois, para a edição não travar.
- `saveDraft` só aceita propostas iguais às da revisão atual. Assim, o cliente não declara entidades.

**Procedimentos** (todos em `protectedProcedure`, com `projectId`)

| Procedimento | Entrada | Saída | Acesso |
|---|---|---|---|
| `tasks.start` | + `mapOrigin?: { kind, itemId }` | como hoje | como hoje |
| `tasks.byId` | `taskId` | como hoje, + `requiresMapTarget`; issue importada abre só para leitura | `requireRead` |
| `tasks.acceptMapEntity` | `taskId`, `requestKey`, `expectedVersion`, `baseRevisionId`, `proposalId` | nova revisão, versão e `entityId` | autora, admin e `requireWrite` |
| `mapLinks.byTask` | `taskId` | vínculos com item, estado, nível, autoria, `canEdit` e `mapHasItems` | `requireRead` |
| `mapLinks.byItem` | `kind`, `itemId`, `cursor?`, `limit?` (1 a 20, padrão 20) | até `limit` issues com andamento e próximo cursor | `requireRead` |
| `mapLinks.add` | `taskId`, `kind`, `itemId`, `operation`, `intent` | vínculo | `requireWrite` |
| `mapLinks.update` | `taskId`, `linkId`, `version`, `operation`, `intent` | vínculo | `requireWrite` |
| `mapLinks.remove` | `taskId`, `linkId`, `version` | — | `requireWrite` |

**Erros novos**

| Motivo | Código | Quando |
|---|---|---|
| `map_target_required` | `PRECONDITION_FAILED` | REQ-015, com `fieldErrors.mapTargets` |
| `map_target_removed` | `PRECONDITION_FAILED` | REQ-017, com os nomes dos itens |
| `map_target_invalid` | `BAD_REQUEST` | item de outro mapa, repetido ou proposta alterada |
| `map_entity_refused` | `PRECONDITION_FAILED` | o mapa recusou a proposta; leva o motivo do mapa |
| `map_link_last` | `PRECONDITION_FAILED` | REQ-026 |
| `map_link_conflict` | `CONFLICT` | REQ-027, ou item já vinculado à issue |

**Seção no corpo**, logo após "Objetivo". Sem alvo válido, o corpo é idêntico ao atual:

```md
## Alvos no mapa

- **Alterar** `Banco` (Banco de dados): `guardar o cupom de cada pedido`
```

Nome e intenção saem como código em linha, com crases escapadas e quebras de linha trocadas por espaço (B-10).

**Issue Author.** O prompt ganha `mapIndex` e, quando houver, `mapOrigin`, ambos como dados. O índice reutiliza `mapPromptIndex` e `describeMapIndex`, com apelidos (`e1`, `c1`) em vez de IDs, sem os removidos e com a responsabilidade cortada em 200 caracteres. O teto próprio é de 100.000 bytes; acima dele, saem primeiro as responsabilidades e depois as conexões. No rascunho enviado de volta à IA, os alvos também usam apelidos. A saída ganha:

```ts
mapTargets: { kind: "entity" | "connection"; alias: string; operation: MapOperation; intent: string }[];
newMapEntities: { intent: string; name: string; type: EntityType; parentAlias: string | null;
  technology: string | null; responsibility: string | null }[];
```

O esquema continua raso, dentro do limite de 10 níveis do Codex. Intenção longa é cortada em 500 caracteres, e o excedente de 20 alvos é descartado.

**Endereço.** `/projects/{id}/map/{nível}?item={itemId}`. O nível é o pai da entidade ou, na conexão, o pai da origem.

## 16. Fluxos principais

**Da conversa ao rascunho**
1. `start` confere leitura e administração, lê o mapa e grava `requires_map_target` e `map_origin`. Um item de origem inválido é recusado. O hash da requisição só inclui a origem quando ela existe, para manter as repetições atuais válidas.
2. O worker monta o prompt com o índice lido naquele momento.
3. A saída é validada, os apelidos viram alvos e os desconhecidos são descartados. No primeiro rascunho, a origem é incluída se faltar, com o título como intenção.
4. No refinamento, `mapTargets` segue o mesmo caminho dos demais campos gerados, e a origem não é recolocada.

**Aceitar proposta**
1. Confere autoria, administração e `requireWrite`.
2. Em uma transação: trava a tarefa e depois `project_maps`; confere versão, revisão e proposta; chama `planMapChanges` com uma criação de entidade em estado Planejado.
3. Se o mapa aceitar, grava entidade, posição e revisão do mapa em nome da pessoa e cria a revisão do rascunho com o alvo no lugar da proposta. Se recusar, desfaz tudo.
4. A repetição com a mesma `requestKey` devolve o resultado gravado (B-05).

**Publicar**
1. A prévia, o `publish` e o worker chamam `MapTargetGuard`; no worker, antes de marcar o envio. A recusa no worker devolve o rascunho, como nas demais falhas anteriores ao envio.
2. Depois da criação no GitHub, `recordCreated` lê os alvos da revisão da tentativa e insere os vínculos, com conflito ignorado. O mesmo ponto atende o worker e o "Verificar agora".
3. Essa inserção não confere a regra nem o estado do item: a issue já existe, e uma recusa deixaria a publicação como incerta.

**Editar vínculos:** o serviço confere acesso e exclusão em andamento. A remoção trava a linha da tarefa, conta os vínculos e aplica REQ-026 se a revisão publicada tinha alvos. Duas remoções simultâneas não conseguem zerar a issue.

## 17. Decisões técnicas

### DEC-01 — Alvos dentro do rascunho versionado
- **Decisão:** `mapTargets` é um campo do rascunho canônico, e o corpo é montado a partir dele.
- **Alternativas consideradas:** *tabela própria para alvos do rascunho*: ficaria fora do hash da prévia e do conflito de versão, e um alvo poderia mudar entre a aprovação e o envio.
- **Consequências:** refinamento e histórico saem de graça, e `previewHash` não muda, porque já cobre a revisão e o corpo. A lista de caminhos editáveis e o limite de `selectedPaths` sobem de 7 para 8 nos campos gerados.

### DEC-02 — Vínculos em tabela, gravados com o registro da publicação
- **Decisão:** `task_map_links` é preenchida na transação de `recordCreated` e, a partir daí, é a única fonte.
- **Alternativas consideradas:** *ler sempre do rascunho*: não atende issues importadas, não permite editar depois e torna lenta a busca por item; *gravar em uma etapa posterior*: uma queda deixaria a issue sem vínculo.
- **Consequências:** o rascunho publicado registra o que foi aprovado, e a tabela, o que vale hoje. Eles podem divergir, e isso é esperado.

### DEC-03 — IA propõe a entidade, e um clique da autora grava
- **Decisão:** a proposta só existe no rascunho até o aceite. O aceite usa as mesmas regras e a mesma escrita do chat do mapa. Isso amplia a DEC-10 da arquitetura: a estrutura muda por conversa com IA, agora também na conversa da issue.
- **Alternativas consideradas:** *formulário no seletor*: contraria a DEC-10; *gravar ao gerar o rascunho*: encheria o mapa de partes que ninguém confirmou; *gravar só ao publicar*: uma recusa do mapa apareceria no pior momento.
- **Consequências:** um rascunho abandonado pode deixar uma entidade planejada (BR-09). A implementação registra essa ampliação na arquitetura como DEC-13, pois DEC-11 e DEC-12 já estão em uso em alterações locais ainda não commitadas.

### DEC-04 — Regra do alvo separada da validação do rascunho
- **Decisão:** `MapTargetGuard` roda na prévia, no `publish` e no worker, fora de `validatePublicationDraft`.
- **Alternativas consideradas:** *incluir em `validatePublicationDraft`*: ela também roda ao salvar o rascunho gerado, e a falta de alvo derrubaria a geração inteira.
- **Consequências:** o rascunho sem alvo existe e pode ser corrigido. O bloqueio mora no servidor; a tela só o antecipa.

### DEC-05 — Exigência marcada no início da conversa
- **Decisão:** `requires_map_target` é gravado no `start` e combinado com o estado do mapa na publicação.
- **Alternativas consideradas:** *data de corte*: depende do momento do deploy e não cobre mapa vazio; *olhar só o mapa na publicação*: bloquearia rascunhos antigos.
- **Consequências:** nenhum backfill, e o motivo da exigência é consultável no banco.

### DEC-06 — Busca no cliente
- **Decisão:** o seletor filtra o resultado de `applicationMap.view`.
- **Alternativas consideradas:** *procedimento de busca*: mais uma consulta por tecla, sem ganho com até 900 itens.
- **Consequências:** a AM-12, que trata mapas grandes, terá de rever isso.

## 18. Segurança, privacidade e permissões

- As permissões de §7 são conferidas nos serviços, com `requireRead`, `requireWrite` e a regra de autoria atual; `canEdit` só orienta a tela.
- Todo item é buscado pelo mapa do projeto autorizado, e todo vínculo, pela tarefa do projeto. IDs de outro projeto recebem a mesma resposta de "não encontrado".
- O índice do mapa vai ao provedor já escolhido para o Issue Author. Pode ser uma assinatura diferente da usada pelo agente do mapa.
- Os alvos passam a ser visíveis para quem lê a issue no GitHub.

## 19. Observabilidade

O worker acrescenta ao registro de cada geração: itens no índice, bytes, alvos sugeridos, descartados e entidades propostas. Recusas de publicação registram o motivo e o ID da tarefa. Vale NFR-04.

## 20. Migração, rollout e reversão

A 0082 é aplicada antes do código novo, pelo fluxo normal da `main`, e não altera linhas existentes. A 0083 vem depois dela e acrescenta a ação `acceptMapEntity` ao check de `task_command_receipts`. Não há flag: BR-01 já limita a regra às conversas novas. O rollback remove a tabela e as duas colunas; **os vínculos são perdidos**, e as issues, os textos no GitHub e as entidades continuam. A reversão segue a ordem inversa: primeiro o rollback da 0083, que apaga os recibos `acceptMapEntity` e recria o check sem essa ação (com esses recibos gravados, o PostgreSQL recusaria a recriação), depois o da 0082. Os recibos de aceite são perdidos; as entidades aceitas continuam no mapa. O código anterior ignora `mapTargets` nos rascunhos. Uma publicação aprovada e ainda não enviada durante a troca pode ser recusada por prévia alterada, e basta aprovar de novo.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Gravar o vínculo falha depois de a issue existir | Baixa | Alto | Inserção sem regras, com FKs sempre válidas e conflito ignorado; V-05 |
| A IA sugere o alvo errado e ninguém percebe | Média | Médio | Alvos visíveis na revisão e na prévia; editáveis depois |
| O índice grande piora o rascunho ou o custo | Média | Médio | Teto e cortes de §15; tamanho registrado |
| Deadlock entre aceite e chat do mapa | Baixa | Médio | Ordem fixa de travas: tarefa e depois mapa; o chat não trava tarefa |
| Tabela nova quebra testes de migrations antigas ou a exclusão | Média | Baixo | V-12 e V-13 |
| Conflito de merge na arquitetura, com DEC-11 e DEC-12 locais | Média | Baixo | Commitar aquelas alterações antes de implementar |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Ferramentas:** Vitest nos dois pacotes, PostgreSQL descartável da suíte de integração e Playwright com o ambiente da skill `e2e-environment`. Os testes seguem a skill `software-testing`.
- **Real:** regras, serviços, routers, PostgreSQL (transações, FKs, travas) e navegador. **Dublê:** a saída do Issue Author e o GitHub, por custo e por não ser possível criar issues reais em teste.
- **Concorrência:** transações simultâneas no banco real, sem esperas fixas.
- **Ponta a ponta:** três jornadas (V-14 a V-16), com mapa e rascunhos semeados, pois o e2e não tem um Issue Author controlado.
- **Sem prova automática:** se Claude Code e Codex reais escolhem bons alvos, propõem entidade só quando falta e aceitam o esquema; como a seção aparece no GitHub real.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-001, REQ-019, BR-02, BR-04, BR-05, B-09, B-10, §9 (texto) | corpo antigo muda; @menção notifica; proposta vai para o texto | funções puras | sem alvo é idêntico; quatro operações; crase, quebra e @; 20 e 21 alvos; 500 e 501 caracteres; item repetido |
| V-02 | US-01 cen. 1, US-02 cen. 1–3, US-03 cen. 1, REQ-005, REQ-006, REQ-010, REQ-013, REQ-014, BR-03, BR-06, B-01, B-02, B-13, P-03 | apelido errado derruba o rascunho; origem omitida some; ID real vai à IA | prompt, esquema, resolução e worker com Postgres; saída da IA roteirizada | alvo conhecido, desconhecido e removido; origem presente, omitida e removida; planejada vira "Criar"; mapa vazio sem índice; corte por tamanho; profundidade do esquema |
| V-03 | REQ-003, REQ-011, §15 (`saveDraft`) | cliente declara entidade; alvo editado é sobrescrito; edição trava por item removido | router e Postgres | proposta inventada ou alterada; item de outro projeto; manter alvo removido; aplicar e descartar `mapTargets` no refinamento |
| V-04 | US-01 cen. 2 e 4, US-02 cen. 2, REQ-015, REQ-017, REQ-018, BR-01, BR-02, B-07, §9 (rascunho antigo) | regra só na tela; rascunho antigo bloqueado; issue criada sem alvo | router, worker e Postgres; GitHub dublado | sem alvo na prévia, no `publish` e no worker; só proposta; planejada aceita; removido entre aprovação e envio; mapa vazio; mapa montado depois; linha antiga; nenhuma chamada de criação nas recusas |
| V-05 | REQ-020, B-08, DEC-02 | vínculo perdido na confirmação tardia; falha após criar deixa a publicação incerta; vínculo duplicado | worker, reconciliação e Postgres; GitHub dublado | criação direta; incerta e depois confirmada; item removido após o envio; repetição do registro; revisão aprovada, e não a mais nova |
| V-06 | US-03 cen. 2–4, REQ-007–009, BR-09, B-05, B-06 | entidade gravada sem o alvo; entidade duplicada; limite ignorado | serviço e Postgres, com transações simultâneas | aceite com posição e revisão do mapa; mesma chave; dois aceites ao mesmo tempo; pai removido; 300 entidades; versão antiga; recusa da proposta |
| V-07 | US-05 cen. 2 e 4, REQ-025–027 | issue fica sem alvo; segunda edição apaga a primeira | serviço e Postgres, com transações simultâneas | adicionar, alterar e tirar; último vínculo de publicada e de importada; duas remoções simultâneas; versão antiga; item repetido |
| V-08 | Permissões de §7, US-05 cen. 3, REQ-025 | quem só lê edita; dado de outro projeto exposto | routers e Postgres; GitHub falso | cada papel em cada procedimento; arquivado; tarefa, vínculo e item de outro projeto; autora sem escrita não aceita proposta |
| V-09 | US-04 cen. 1 e 3, REQ-021, REQ-022, REQ-024, BR-07, BR-08, NFR-01 (servidor) | rascunho na lista; filhos somados; vínculo some com o item | serviço e Postgres | 0, 20 e 21 issues; ordem; rascunho ausente; item removido; andamento em cada etapa e sem responsável; 1.000 vínculos |
| V-10 | US-01 cen. 3, US-03, REQ-002–004, REQ-007, REQ-011, REQ-016–018, B-03, B-04, NFR-01 (busca), NFR-03 | bloqueio sem explicação; proposta aceita com edição pendente; busca sensível a acento | componentes; cliente tRPC dublado | buscar, adicionar, editar e tirar; nada encontrado; erro ao carregar; aceitar e recusar; motivos de bloqueio; mapa vazio; teclado |
| V-11 | US-02 cen. 1, 3 e 4, US-04 cen. 2, US-05 cen. 1 e 3, REQ-012, REQ-023, REQ-024, REQ-028, B-01, B-11, B-12 | ação aparece para quem não pode; aviso em issue do Flow Dev; seleção perdida | componentes; cliente tRPC dublado | painel com entidade, conexão e sem item; inspetor vazio, com lista e com erro; aviso por origem, papel e mapa; endereço com item inexistente |
| V-12 | REQ-029 | exclusão travada pela FK; entidade apagada junto | rotina de exclusão e Postgres | issue com vínculos; tabela presente na lista de limpeza; entidade permanece |
| V-13 | §9, §14, migration 0082 | rascunho ou tarefa antiga muda; rollback incompleto | Postgres | migrar com tarefas e rascunhos existentes; checks e únicos; rollback; testes de migrations antigas |
| V-14 | US-01 cen. 2–3 ponta a ponta | regra, seletor e salvamento não ligados | Playwright e banco | rascunho semeado sem alvo → bloqueio → busca → adiciona → salva → recarrega com o alvo e sem o bloqueio |
| V-15 | US-02 cen. 1 ponta a ponta | origem perdida entre mapa e conversa | Playwright e banco | seleciona a entidade → Ajustar → Criar issue → painel mostra o alvo → envia → origem gravada na tarefa |
| V-16 | US-04 e US-05 cen. 1–2 ponta a ponta | navegação quebrada entre as telas | Playwright e banco | importada com aviso → vincula → aviso some → abre o item no mapa → inspetor lista a issue → volta ao trabalho |

NFR-02 e NFR-04 são cobertos em V-02: uma chamada por geração e registro sem nomes nem intenções.

## 24. Definição de pronto

- V-01 a V-16 implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erro.
- Durante o trabalho, só os testes da feature: `vitest run <arquivos>` em cada pacote (integração com `--config vitest.integration.config.ts`). No fim, as três jornadas em um só comando, depois de `pnpm --dir apps/web e2e:prepare`. A suíte completa fica para a Regressão.
- Migration registrada no journal, com número e `when` sem colisão e rollback testado.
- `arquitetura.md` com a ampliação da DEC-10; `PRODUCT.md` e, se surgir componente novo, `DESIGN.md` atualizados.

---

## Questões em aberto

Nenhuma. As premissas P-01 a P-05 podem ser corrigidas na revisão.

## Sugestões fora do escopo

- **Contar as issues na figura do canvas:** mostraria onde há trabalho sem abrir cada item.
- **Mudar o estado para "Identificado" quando a issue que cria a entidade terminar:** hoje ela continua Planejado até alguém pedir no chat.

## Histórico

- 2026-12-31 — Criação da spec a partir da Issue #90, com as decisões tomadas na conversa.
- 2027-01-01 — Revisão 001, lote 4: registradas a migration 0083 e a ordem do rollback (§14, §20); `tasks.byId` com `requiresMapTarget` e issue importada só para leitura, decisão da operadora (§15); campos reais da saída da IA, de `mapLinks.byItem` (`limit`) e de `update` e `remove` (`taskId`) (§13, §15).
