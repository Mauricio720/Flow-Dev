# Spec: Etapa de QA com planejamento, rodadas automáticas e relatório completo em tela

> **Status:** Em revisão · **Data:** 2026-11-29 · **Nível:** L4 — spec ancorada (Issue #16)
> **Contexto lido:** Issue #16; skills `.agents/skills/qa-report/` e `.agents/skills/qa-execution/` (SKILL.md, `references/status-and-reporting.md`, `fix-loop.md`, `session-protocol.md`, `bug-registry.md`, `qa-docs-layout.md`, `assets/report-template.md`); `docs/qa/README.md`; spec da Revisão (`docs/specs/revisao-automatica-da-feature/spec.md`, §7 e §12–§17) e a da rota direta (`Flow_Dev-worktrees/issue-22/docs/specs/revisao-na-execucao-direta/spec.md`); `packages/api/drizzle/0042_deterministic_qa.sql` e `0053_review_cycles.sql`; `application/services/review/*`; `application/terminal/sessionContext.ts` (`FLOW_DEV_SKILLS`); `application/services/terminal/artifactCaptureService.ts`; `infra/terminal/fsCheckoutFileReader.ts`; `infra/database/schema/tasks/images.ts`; `apps/web/src/app/api/task-images/[imageId]/route.ts`; `apps/web/src/features/issues/assigned-work/` (`OperatorStages.tsx`, `Review*.tsx`, `artifactMarkdown.ts`); `apps/web/package.json` (`mermaid` declarado e sem uso).

## Resumo para revisão

- **O que muda:** depois da **Revisão** aprovada, o trabalho ganha a etapa **QA**, que é opcional. A operadora escolhe quem testa e quem corrige e inicia um ciclo no molde da Revisão:
  - a sessão de QA planeja com a `qa-report`, sobe o app e testa pelo browser com a `qa-execution`, grava o relatório e o veredito;
  - se reprovar, a sessão de Execução corrige e o QA testa de novo, sem limite de rodadas;
  - a etapa mostra por completo o plano do ciclo, com os fluxogramas desenhados, e o relatório de cada rodada, com as capturas de tela no lugar em que o relatório as cita.
- **Por quê:** a Revisão confere o código contra a spec, mas ninguém usa a feature como uma pessoa usuária usaria. As skills de QA já existem no repositório, mas o Flow Dev não as oferece às sessões.
- **Decisões principais:**
  - DEC-01: o ciclo de QA reaproveita as tabelas e o motor do ciclo de revisão, com uma coluna de tipo;
  - DEC-02: as capturas são copiadas para o banco ao fim de cada rodada e servidas por uma rota autenticada;
  - DEC-03: planejar e testar são dois turnos da mesma sessão;
  - DEC-07: as ações `qa_*` da migration 0042 não são reaproveitadas.
- **Riscos principais:**
  - rodadas de browser são longas e não têm limite, então o consumo pode ser alto;
  - generalizar o motor da Revisão pode quebrá-la (§21);
  - o app do projeto pode não subir na máquina, e então a rodada para com o motivo.
- **Como vamos verificar:**
  - regras puras do documento de etapa, dos prompts, das referências de imagem e da renderização;
  - o passo do ciclo com Postgres real e runtime roteirizado;
  - a rota de imagem com autorização real;
  - uma jornada Playwright: iniciar, ver Reprovada com captura, Executando e Aprovada.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

Um trabalho (a feature de uma Issue) passa por Planejamento, Spec e Tarefas e termina na Revisão, um ciclo automático em que uma sessão revisa contra a spec e outra corrige, até Aprovada ou Aprovada com ressalvas. A Revisão lê código e documentos e não usa o produto.

O repositório já traz duas skills de QA de uso real:
- a **qa-report** planeja: escreve, na árvore viva `docs/qa/`, as personas, as jornadas (cada uma com um fluxograma), os cenários e os roteiros de sessão;
- a **qa-execution** executa: sobe o app, percorre as jornadas pelo browser no papel de uma persona, registra os bugs com cinco níveis de impacto e grava um relatório datado em `docs/qa/reports/`, com capturas de tela em `docs/qa/evidence/`, uma pasta fora do Git. O relatório termina com um veredito: `ready`, `ready with blocked items` ou `not ready`.

A Issue #16 pede uma etapa de QA com essas duas skills, em que a execução "funcione bem parecida com a review, com rodadas automáticas até a aprovação", e em que o resultado "apareça em tela por completo, com imagens e tudo". A Issue chama a skill de execução de "qa-execute"; no repositório, ela se chama `qa-execution`.

O "Contexto relevante" da Issue cita a migration 0041. O planejamento citou também a 0042, que registra `qa_plan`, `qa_execute`, `qa_fix` e `qa_retest`. As duas são da etapa CompozyOS, já removida do produto, e não servem de base (DEC-07).

## 2. Usuários e papéis

- **Pessoa operadora** (quem tem a posse do trabalho): escolhe QA e Execução, inicia o ciclo, age nas ressalvas e nas falhas, para o ciclo e responde perguntas e permissões das sessões dele.
- **Membro com leitura do projeto:** acompanha a etapa, o plano, os relatórios e as imagens, sem controles.

## 3. Objetivos

- Testar a feature como uma pessoa usuária, com um clique, depois da Revisão aprovada.
- Corrigir e testar de novo de forma automática até a aprovação, sem encadear sessões à mão.
- Ler na própria etapa o plano do ciclo e o relatório de cada rodada, completos, com fluxogramas e capturas.
- Guardar as capturas mesmo depois que o worktree for removido.

## 4. Fora de escopo

- **QA obrigatório para publicar:** a etapa é opcional e não muda o gate da publicação da Issue #20 (decisão da operadora).
- **Limite de rodadas:** decisão da operadora, como na Revisão.
- **Laço de correção da própria `qa-execution`:** quem corrige é a sessão de Execução (decisão da operadora).
- **Nova revisão automática depois das correções do QA:** ver Sugestões.
- **Mostrar a etapa QA na lista Em andamento:** ver Sugestões.
- **Imagens nos documentos da aba Artefatos:** continuam aparecendo como texto alternativo (§9).
- **URL ou comando do app informados na tela:** a sessão de QA sobe o app sozinha (decisão da operadora).
- **Mudar as skills `qa-report` e `qa-execution`:** os prompts adaptam o uso delas (§7.5).
- **Commit, push ou PR:** continuam fora de qualquer ciclo.

## 5. Histórias de usuário

### US-01 — Iniciar o QA depois da Revisão (P1)
Como pessoa operadora, quero iniciar um QA com um clique quando a revisão for aprovada, para testar a feature como uma pessoa usuária.
- **Por que P1:** é a entrada da etapa.
- **Teste independente:** com uma revisão Aprovada, iniciar abre a sessão de QA com o prompt de planejamento.
- **Cenários de aceite:**
  1. **Dado** um trabalho cujo último ciclo de revisão está Aprovada e que nunca teve QA, **quando** a operadora abre a aba QA, **então** vê QA e Execução no padrão das sessões e "Iniciar QA" habilitado.
  2. **Dado** um QA anterior com o QA em Codex · gpt-5 · Alto, **quando** ela volta à aba, **então** QA vem com essa escolha.
  3. **Dado** que o último ciclo de revisão está Revisando, **então** "Iniciar QA" fica desabilitado com "Há uma revisão em andamento neste trabalho."
  4. **Dado** um QA em Testando, **quando** a operadora tenta iniciar uma revisão, **então** o início é recusado com "Há um QA em andamento neste trabalho."

### US-02 — Rodadas automáticas até a aprovação (P1)
Como pessoa operadora, quero que o QA reprove, a Execução corrija e o QA reteste sozinhos, para receber a feature testada sem acompanhar cada passo.
- **Por que P1:** é o pedido central da Issue.
- **Teste independente:** um roteiro com reprovação na rodada 1 e aprovação na rodada 2 termina Aprovada usando só duas sessões.
- **Cenários de aceite:**
  1. **Dado** um ciclo recém-iniciado, **quando** a sessão de QA termina o planejamento, **então** recebe na mesma sessão a mensagem de execução do QA.
  2. **Dado** o QA com veredito `not ready` na rodada 1, **então** a rodada 1 fica Reprovada, a sessão de Execução abre com o relatório e, quando ela termina, a sessão de QA recebe o reteste na rodada 2.
  3. **Dado** o veredito `ready` na rodada 2, **então** o ciclo fica "Aprovado na rodada 2" e as duas sessões são encerradas.
  4. **Dado** que a sessão de QA não conseguiu subir o app, **então** o ciclo fica "Parado por falha na rodada 1: O QA não conseguiu testar: {motivo}", com "Tentar de novo".

### US-03 — Ver o plano e os relatórios completos, com imagens (P1)
Como pessoa operadora, quero ler na etapa o plano e o relatório de cada rodada com as capturas, para entender o que foi testado e o que quebrou sem abrir arquivos.
- **Por que P1:** é a segunda decisão explícita da Issue.
- **Teste independente:** uma rodada com um relatório que cita duas capturas mostra o relatório inteiro com as duas imagens no lugar citado.
- **Cenários de aceite:**
  1. **Dado** a rodada 1 com um relatório que cita `![Login com erro](../evidence/2026-11-28-x/CH-login-3.png)`, **quando** a operadora abre a rodada, **então** vê o relatório inteiro e a imagem no ponto da citação, com "Login com erro" como texto alternativo.
  2. **Dado** um plano com a jornada `J-login.md` contendo um fluxograma, **então** a seção Plano mostra a jornada inteira com o fluxograma desenhado.
  3. **Dado** um relatório que cita uma captura de 7 MB, **então** no lugar dela aparece "Imagem não disponível: maior que 5 MB", e o resto do relatório é exibido.
  4. **Dado** o worktree do trabalho já removido, **quando** um membro abre a rodada, **então** as imagens continuam aparecendo.

### US-04 — Agir nas ressalvas, nas falhas e parar (P2)
Como pessoa operadora, quero aceitar ressalvas, pedir mais uma correção, tentar de novo ou parar, para decidir o que a automação não decide.
- **Por que P2:** sem isso o ciclo ainda testa e corrige, mas trava em ressalvas e falhas.
- **Teste independente:** um ciclo em Aprovado com ressalvas aceita "Pedir correção" e volta a Executando na mesma rodada.
- **Cenários de aceite:**
  1. **Dado** o veredito `ready with blocked items`, **então** o ciclo fica "Aprovado com ressalvas na rodada 1. Aceite as ressalvas ou peça mais uma correção."
  2. **Dado** esse estado, **quando** ela escolhe "Aceitar ressalvas", **então** o ciclo fica "Ressalvas aceitas na rodada 1" e as sessões são encerradas.
  3. **Dado** um ciclo em Testando, **quando** ela confirma "Parar QA", **então** o ciclo fica "Parado por você na rodada {n}" e as duas sessões são encerradas.

## 6. Requisitos funcionais

**Aba e início**
- **REQ-001** (US-01): QUANDO o trabalho tiver um ciclo de revisão terminado em Aprovada ou Ressalvas aceitas, ou algum ciclo de QA, o sistema DEVE exibir a aba QA logo depois da aba Revisão, em qualquer rota.
- **REQ-002** (US-01): QUANDO a operadora abrir a aba sem ciclo de QA não final, o sistema DEVE preencher QA e Execução com as escolhas do último ciclo de QA do trabalho ou, sem ciclo anterior, com o padrão das sessões.
- **REQ-003** (US-01): QUANDO a operadora iniciar o QA, o sistema DEVE criar o ciclo em Testando, na rodada 1, e abrir a sessão de QA com o prompt de planejamento (§7.5).
- **REQ-004** (US-01): SE o último ciclo de revisão do trabalho não estiver em Aprovada ou Ressalvas aceitas, ENTÃO o sistema DEVE recusar o início do QA com o texto de §7.4.
- **REQ-005** (US-01): SE o trabalho tiver um ciclo não final, de revisão ou de QA, ENTÃO o sistema DEVE recusar o início de outro ciclo de qualquer tipo, com o texto de §7.4 que nomeia o ciclo em andamento.
- **REQ-006** (US-01): SE houver sessões abertas no trabalho ao iniciar, ENTÃO o sistema DEVE pedir a confirmação de §7.4 antes de criar o ciclo.
- **REQ-007** (US-01): QUANDO o mesmo pedido de início chegar de novo com a mesma chave, o sistema DEVE devolver o ciclo já criado, sem criar outro.
- **REQ-008** (US-01): SE quem pede não for a operadora do trabalho, ENTÃO o sistema DEVE recusar o início e as ações.

**Ciclo**
- **REQ-010** (US-02): QUANDO a sessão de QA terminar o turno de planejamento com `etapa: plano` válido, o sistema DEVE mandar à mesma sessão a mensagem de execução do QA (§7.5).
- **REQ-011** (US-02): QUANDO a sessão de QA terminar o turno de teste com `etapa: execute` válido, o sistema DEVE registrar a rodada como Reprovada, com o relatório e as capturas dele (REQ-040), passar a Executando e mandar à sessão de Execução o prompt do papel, abrindo-a se for a primeira vez.
- **REQ-012** (US-02): QUANDO o turno de teste terminar com `etapa: aprovada` válido, o sistema DEVE registrar a rodada como Aprovada, passar o ciclo a Aprovada e encerrar as sessões do ciclo.
- **REQ-013** (US-04): QUANDO o turno de teste terminar com `etapa: ressalvas` válido, o sistema DEVE registrar a rodada como Aprovada com ressalvas e passar o ciclo a Aprovada com ressalvas, sem encerrar as sessões.
- **REQ-014** (US-02): QUANDO a sessão de Execução terminar com `etapa: qa` válido, o sistema DEVE passar à rodada seguinte, em Testando, e mandar à sessão de QA a mensagem de reteste (§7.5).
- **REQ-015** (US-02): QUANDO a sessão de QA gravar `etapa: bloqueada`, o sistema DEVE passar o ciclo a Parada por falha com "O QA não conseguiu testar: {motivo}", usando a linha `motivo` do documento ou "motivo não informado".
- **REQ-016** (US-02): SE a sessão da vez terminar o turno sem um documento de etapa válido (§7.3), ENTÃO o sistema DEVE passar o ciclo a Parada por falha com o motivo de §7.4.
- **REQ-017** (US-02): ENQUANTO uma sessão do ciclo tiver pergunta ou permissão pendente, o sistema NÃO DEVE ler o documento de etapa nem avançar o ciclo.
- **REQ-018** (US-02): O sistema DEVE usar no máximo uma sessão de QA e uma de Execução por ciclo, continuadas de rodada em rodada por mensagens, sem limite de rodadas.
- **REQ-019** (US-02): SE a sessão da vez for interrompida ou encerrada antes de terminar a etapa, ENTÃO o sistema DEVE passar o ciclo a Parada por falha com o motivo de §7.4.
- **REQ-020** (US-02): SE a operadora perder a posse do trabalho ou o planejamento deixar de estar aprovado, ENTÃO o sistema DEVE passar o ciclo a Parada com o motivo de §7.4 e encerrar as sessões.

**Ações da operadora** (estados e transições em §7.1)
- **REQ-021** (US-04): QUANDO a operadora confirmar "Parar QA", o sistema DEVE passar o ciclo a Parada e encerrar as sessões dele.
- **REQ-022** (US-04): QUANDO a operadora escolher "Tentar de novo" em Parada por falha, o sistema DEVE mandar de novo a última mensagem da etapa à mesma sessão, ou o prompt inicial do papel a uma sessão substituta (§7.5), sem mudar a rodada.
- **REQ-023** (US-04): QUANDO a operadora escolher "Encerrar QA" em Parada por falha, o sistema DEVE passar o ciclo a Parada.
- **REQ-024** (US-04): QUANDO a operadora escolher "Aceitar ressalvas", o sistema DEVE passar o ciclo a Ressalvas aceitas e encerrar as sessões.
- **REQ-025** (US-04): QUANDO a operadora escolher "Pedir correção" em Aprovada com ressalvas, o sistema DEVE passar a Executando, na mesma rodada, e mandar à Execução o prompt de ressalvas.
- **REQ-026** (US-04): SE uma ação chegar para uma versão do ciclo que já mudou, ENTÃO o sistema DEVE recusá-la com "O QA mudou. Veja o estado atual."

**Exibição**
- **REQ-030** (US-03): O sistema DEVE listar as rodadas do ciclo atual com número, veredito e data.
- **REQ-031** (US-03): QUANDO a operadora abrir uma rodada (por padrão, a mais recente com relatório), o sistema DEVE exibir o relatório inteiro, formatado, com cada captura citada no lugar da citação.
- **REQ-032** (US-03): SE uma captura citada não tiver sido guardada, ENTÃO o sistema DEVE mostrar no lugar dela o texto alternativo e "Imagem não disponível: {motivo}" (§7.6).
- **REQ-033** (US-03): O sistema DEVE exibir o plano do ciclo: cada documento que a sessão de QA gravou com a skill de planejamento durante o ciclo, inteiro, na última versão, agrupado em Jornadas, Roteiros, Cenários e Outros.
- **REQ-034** (US-03): QUANDO um documento do plano ou do relatório trouxer um fluxograma, o sistema DEVE desenhá-lo e, SE o desenho falhar, ENTÃO mostrar o código do fluxograma.
- **REQ-035** (US-03): ENQUANTO o ciclo não estiver em estado final, a etapa DEVE reler o estado a cada 3 s e mostrar rodadas e relatórios novos sem recarregar a página.
- **REQ-036** (US-03): O sistema DEVE permitir abrir a conversa de cada sessão do ciclo, como na Revisão.
- **REQ-037** (US-03): As capturas guardadas DEVEM continuar visíveis depois que o worktree do trabalho for removido.

**Captura e skills**
- **REQ-040** (US-03): QUANDO uma rodada registrar um relatório, o sistema DEVE guardar as imagens que o relatório cita, dentro dos limites de §7.6, e registrar o motivo das que não guardou.
- **REQ-041** (US-01): As sessões abertas pelo Flow Dev DEVEM ter as skills `qa-report` e `qa-execution` disponíveis com o prefixo do Flow Dev, mesmo que o projeto do trabalho não as tenha.

**Permissões**
- **REQ-045** (US-03): O sistema DEVE mostrar a membros com leitura do projeto a etapa, o plano, os relatórios e as imagens, sem controles.
- **REQ-046** (US-03): SE quem pede uma imagem não tiver sessão, ENTÃO o sistema DEVE responder 401, como as outras rotas autenticadas; SE tiver sessão mas não puder ver o trabalho dela, ENTÃO o sistema DEVE responder como se a imagem não existisse (404).

## 7. Regras de negócio

### 7.1 Estados, ações e transições

Os estados são os da Revisão (spec da Revisão §7.1), com os nomes abaixo. Nos textos da tela (§7.4) eles vão para o masculino, porque o sujeito é "o QA": Aprovado, Parado.

| Estado | Final? | Ações da operadora | Transições do sistema |
|---|---|---|---|
| Testando (planejando ou testando) | não | Parar QA → Parada | `plano` → mesma rodada, turno de teste · `execute` → Executando · `aprovada` → Aprovada · `ressalvas` → Aprovada com ressalvas · `bloqueada` ou falha → Parada por falha · REQ-020 → Parada |
| Executando | não | Parar QA → Parada | `qa` → Testando (rodada + 1) · falha → Parada por falha · REQ-020 → Parada |
| Aprovada com ressalvas | não | Aceitar ressalvas → Ressalvas aceitas · Pedir correção → Executando | REQ-020 → Parada |
| Parada por falha | não | Tentar de novo → mesma etapa · Encerrar QA → Parada | etapa válida gravada pela sessão da vez → a transição dela · REQ-020 → Parada |
| Aprovada · Ressalvas aceitas · Parada | sim | Iniciar QA: ciclo novo, com sessões novas | — |

- **Invariantes:**
  - no máximo **um ciclo não final por trabalho, somando revisão e QA**, para que duas sessões nunca corrijam o mesmo código ao mesmo tempo;
  - o planejamento acontece só na rodada 1 de cada ciclo; as rodadas seguintes são retestes;
  - a sessão de Execução só abre na primeira vez que é necessária.
- **Gate do início:** o último ciclo de revisão do trabalho, pela data de início, está em Aprovada ou Ressalvas aceitas, e não há ciclo não final. Uma revisão nova, iniciada depois de um QA, fecha o gate até ser aprovada; os ciclos de QA anteriores continuam visíveis.
- **Pasta do ciclo:** a pasta da revisão aprovada que liberou o gate. O documento de etapa fica em `{pasta}/qa/etapa.md`.

### 7.2 Estado da aba QA

Igual à aba Revisão (spec da Revisão §7.2): Pendente sem ciclo ou com o último ciclo em Parada; Em andamento em Testando ou Executando; Aguardando você com pendência na sessão ou em Aprovada com ressalvas; Falhou em Parada por falha; Concluída em Aprovada ou Ressalvas aceitas.

### 7.3 Documento de etapa

- **Local e formato:** `{pasta}/qa/etapa.md`, com linhas `chave: valor`. O Flow Dev lê `etapa`, `relatorio` e `motivo` e ignora o resto. Só as sessões do ciclo gravam o documento.
- **Valores de `etapa`:**

  | Quem grava | Turno | Valor | Significado |
  |---|---|---|---|
  | QA | planejamento | `plano` | Plano pronto: o QA executa |
  | QA | teste | `execute` | Veredito `not ready`: a Execução corrige |
  | QA | teste | `aprovada` | Veredito `ready` |
  | QA | teste | `ressalvas` | Veredito `ready with blocked items` |
  | QA | qualquer | `bloqueada` | Não conseguiu subir o app ou usar o browser (`motivo`) |
  | Execução | — | `qa` | Correções feitas: o QA reteste |

- **Validade:** como na Revisão (§7.3 dela), o documento vale só se foi gravado pela sessão da vez depois do início da vez e se traz um valor permitido para o turno. Nos valores `execute`, `aprovada` e `ressalvas`, `relatorio` precisa apontar um `.md` em `docs/qa/reports/`, sem "..", gravado nessa mesma vez e com caminho diferente dos relatórios das rodadas anteriores do ciclo.
- **Leitura:** quando a sessão da vez termina o turno sem pedido pendente.

### 7.4 Textos exatos

Os textos da Revisão (spec da Revisão §7.4) valem com "revisão" trocado por "QA" e "Revisando" por "Testando". Os textos específicos do QA são estes:

| Situação | Texto |
|---|---|
| Etapa atual | "Rodada {n} · Planejando com {escolha}" · "Rodada {n} · Testando com {escolha}" · "Rodada {n} · Executando com {escolha}" |
| Estados finais e de espera | "Aprovado na rodada {n}" · "Aprovado com ressalvas na rodada {n}. Aceite as ressalvas ou peça mais uma correção." · "Ressalvas aceitas na rodada {n}" · "Parado por você na rodada {n}" · "Parado por falha na rodada {n}: {motivo}" · "Parado na rodada {n}: {motivo}" |
| Gate fechado | "Libera quando a revisão estiver aprovada." |
| Recusas de início | "Há uma revisão em andamento neste trabalho." · "Há um QA em andamento neste trabalho." · "A revisão deste trabalho não está aprovada." |
| Sem ciclo (membro) | "O QA ainda não começou." |
| Confirmações | Sessões abertas: "Há {k} sessões abertas neste trabalho. O QA pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?" · Parar: "As duas sessões do ciclo serão encerradas. O que elas já mudaram no checkout continua lá. Parar o QA?" |
| Motivos de falha | "O QA não conseguiu testar: {motivo}" · "A sessão de QA terminou sem atualizar {documento}." · "A sessão de execução terminou sem atualizar {documento}." · "O relatório indicado em {documento} não é novo." · "A sessão foi interrompida ou encerrada antes de terminar a etapa." |
| Motivos de parada | "Você não opera mais este trabalho." · "O planejamento não está mais aprovado." |
| Plano vazio | "Este ciclo reaproveitou o plano existente: nenhum documento de plano foi gravado." |
| Relatório grande | "O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em {caminho}." |

### 7.5 Prompts e mensagens exatos

`{documento}` é `{pasta}/qa/etapa.md`. `{relatorio}` é o caminho sugerido, `docs/qa/reports/{AAAA-MM-DD}-{segmento}-rodada-{n}.md`, em que `{segmento}` é o último segmento de `{pasta}`. `{caminho}` é o relatório da rodada. Todos passam pela validação de caminho dos prompts do plano. Para as sessões de QA, os blocos `{regras-do-teste}` e `{bloqueio}` abaixo entram no fim de cada mensagem de teste.

- **`{regras-do-teste}`:** `Suba o app conforme docs/qa/README.md e derrube-o ao terminar. Não corrija nada: pule o Passo 7 e registre cada achado no registro de bugs, porque outra sessão corrige. Salve o relatório em {relatorio} e insira cada captura citada com a sintaxe de imagem do Markdown, com o caminho relativo ao relatório. Ao terminar, grave em {documento} a linha "relatorio: " com o caminho do relatório e a linha "etapa: execute" se o Verdict for not ready, "etapa: aprovada" se for ready ou "etapa: ressalvas" se for ready with blocked items.`
- **`{bloqueio}`:** `Se não conseguir subir o app ou usar o browser, não continue: grave em {documento} a linha "etapa: bloqueada" e a linha "motivo: " com o que faltou, em uma frase.`
- **QA, planejamento (prompt inicial):**
  ```
  /flow-dev:qa-report docs/qa Planeje um ciclo de QA de branch para as mudanças deste trabalho (commits da branch e mudanças não commitadas), cobrindo cada mudança visível para quem usa o produto. Ao terminar, grave em {documento} a linha "etapa: plano". {bloqueio}
  ```
- **QA, teste (depois do plano):** `/flow-dev:qa-execution docs/qa Execute o ciclo de QA que você acabou de planejar. {regras-do-teste} {bloqueio}`
- **QA, reteste (rodada ≥ 2):** `/flow-dev:qa-execution docs/qa A execução corrigiu os bugs do relatório {caminho}. Reteste esses bugs, as jornadas que as correções tocaram e uma jornada vizinha. {regras-do-teste} {bloqueio}`
- **Execução, prompt inicial:** `Corrija os bugs abertos do relatório de QA {caminho}, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois), e rode a suíte automatizada do projeto antes de terminar. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em {documento}.`
- **Execução, continuação:** `O QA reprovou de novo em {caminho}. Corrija os bugs dele como antes e, ao terminar, grave "etapa: qa" em {documento}.`
- **Execução de ressalvas** (vale também quando a sessão de Execução ainda não existe): `Corrija o que depende de código nas ressalvas do relatório de QA {caminho} (bugs abertos e "Decisions for a Human" com recomendação), com um teste de regressão por correção, e rode a suíte automatizada do projeto. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: qa" em {documento}.`
- **Sessão substituta:** uma sessão de QA substituta recebe o planejamento se a rodada 1 ainda não passou de `plano`. Nos outros casos, recebe o reteste com o relatório atual ou, na rodada 1, o teste. Uma sessão de Execução substituta recebe o prompt inicial do papel.

### 7.6 Imagens do relatório

- **Origem:** cada imagem citada com a sintaxe de imagem do Markdown no relatório da rodada, com o caminho relativo ao arquivo do relatório. Citações repetidas do mesmo caminho guardam uma imagem só.
- **Limites:** PNG, JPEG, GIF ou WebP, com o tipo conferido pelo conteúdo e não pela extensão; até **5 MB** por imagem; até **40 imagens por rodada**, na ordem em que aparecem no relatório.
- **Caminho:** a citação é resolvida relativa ao diretório do relatório. Um ".." é aceito enquanto o caminho resolvido, com links simbólicos seguidos, continuar dentro do checkout (por exemplo `../evidence/x.png` a partir de `docs/qa/reports/`).
- **Motivos de "Imagem não disponível":** "fora do trabalho" (o caminho resolvido sai do checkout, por ".." ou por link simbólico), "arquivo não encontrado" (também quando o arquivo existe mas não pode ser lido), "não é uma imagem", "maior que 5 MB", "limite de 40 imagens por rodada".
- **Endereços externos** (`http…`) não são buscados e aparecem como texto alternativo, sem motivo.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Relatório da rodada 2 com o mesmo caminho da rodada 1 | Parada por falha: "O relatório indicado em {documento} não é novo." | §7.3, REQ-016 |
| B-02 | Relatório sem nenhuma captura | Exibido inteiro, sem avisos | REQ-031 |
| B-03 | Relatório com 45 capturas | As 40 primeiras aparecem; as 5 últimas mostram "limite de 40 imagens por rodada" | §7.6 |
| B-04 | Captura `../../../etc/passwd.png` ou link simbólico para fora do checkout | Não lida; aviso "fora do trabalho" | §7.6, NFR-01 |
| B-05 | Arquivo `.png` com conteúdo de texto | Não guardado; aviso "não é uma imagem" | §7.6 |
| B-06 | A mesma captura citada duas vezes | Guardada uma vez e exibida nos dois lugares | §7.6 |
| B-07 | A `qa-report` reaproveitou o plano sem gravar documentos | Seção Plano com o texto "Plano vazio" de §7.4 | REQ-033 |
| B-08 | Relatório acima de 1 MB (limite de captura de artefatos) | Rodada registrada; o texto "Relatório grande" no lugar do relatório | §7.4 |
| B-09 | Fluxograma com sintaxe inválida | Mostra o código; o resto do documento segue | REQ-034 |
| B-10 | Fluxograma com links ou scripts | Desenhado sem executar scripts e sem links ativos | NFR-02 |
| B-11 | Duas abas clicam "Parar QA" ao mesmo tempo | A primeira vale; a segunda recebe "O QA mudou. Veja o estado atual." | REQ-026 |
| B-12 | Sessão em Codex num modo de permissão que impede subir o app | A sessão grava `bloqueada` e o ciclo para com o motivo; se não gravar, vale REQ-016 | REQ-015 |
| B-13 | A operadora inicia uma revisão nova depois de um QA Aprovado | O gate do QA fecha até a nova revisão ser aprovada; o QA anterior continua visível | §7.1 |
| B-14 | Trabalho excluído com QA em andamento | O ciclo para e ciclos, rodadas e imagens são apagados, como na Revisão | §14 |

## 9. Comportamento que não muda

- QUANDO a Revisão for iniciada sem QA em andamento, o sistema DEVE CONTINUAR A seguir a spec da Revisão sem mudança: estados, prompts, textos, documento `reviews/etapa.md` e escolhas lembradas. A única mudança é a recusa de REQ-005.
- QUANDO a aba Artefatos exibir um documento, o sistema DEVE CONTINUAR A mostrar imagens como texto alternativo. O relatório de QA também aparece lá, como qualquer documento capturado.
- QUANDO a lista Em andamento calcular a etapa e a última atividade de um trabalho, o sistema DEVE CONTINUAR A considerar só os ciclos de revisão.
- QUANDO a publicação (Issue #20) avaliar se o trabalho pode ser publicado, o sistema DEVE CONTINUAR A ignorar o QA.
- QUANDO uma sessão de outra finalidade capturar artefatos, o sistema DEVE CONTINUAR A capturar só Markdown, como hoje.
- QUANDO uma rota sem revisão aprovada for aberta (por exemplo, a rota direta antes da Issue #22), o sistema DEVE CONTINUAR A não mostrar a aba QA.
- As tabelas legadas `task_execution_*` e o `qa_result` da 0042 DEVEM CONTINUAR intocados.

## 10. Requisitos não funcionais

- **NFR-01** (segurança): imagens só são lidas de dentro do checkout do trabalho, com o caminho resolvido de verdade (nenhum ".." nem link simbólico que leve para fora), e só são servidas a quem tem sessão e pode ver o trabalho. A autorização é checada no servidor, junto da leitura da imagem.
- **NFR-02** (segurança): o relatório e o plano continuam sem HTML cru (HTML escapado, links só `http(s)`, `mailto` e `#`). Uma imagem só recebe endereço se pertencer à mesma rodada. Os fluxogramas são desenhados no modo estrito da biblioteca, sem scripts nem rótulos HTML.
- **NFR-03** (desempenho): a leitura a cada 3 s não traz conteúdo de relatório, de plano nem bytes de imagem; esse conteúdo é buscado ao abrir uma rodada e não é buscado de novo enquanto a versão não mudar. As imagens são carregadas sob demanda e ficam em cache privado imutável.
- **NFR-04** (volume): no máximo 40 imagens de até 5 MB por rodada (§7.6).
- **NFR-05** (acessibilidade): cada imagem usa o texto alternativo do relatório ou, se vazio, "Captura {k} da rodada {n}". Cada fluxograma tem o rótulo "Fluxograma de {nome do documento}", e o código dele fica disponível para leitores de tela.
- **NFR-06** (operação): cada transição do ciclo e cada captura de imagens gera um log com ciclo, tipo, rodada e contagens, no padrão do log da Revisão.

## 11. Premissas e dependências

- **P-01:** a "qa-execute" da Issue é a skill `qa-execution` do repositório.
- **P-02:** a árvore de QA do projeto do trabalho é `docs/qa/`, o padrão das skills. A `qa-report` a cria se faltar.
- **P-03:** a máquina do serviço de sessões tem o `agent-browser` instalado. Sem ele, a sessão grava `bloqueada` (REQ-015).
- **P-04:** a `qa-execution` termina o relatório com um `Verdict` entre `ready`, `ready with blocked items` e `not ready`. O mapeamento é feito pela sessão, conforme o prompt (DEC-08).
- **P-05:** as duas skills têm `disable-model-invocation: true`, então só entram por comando no início de uma mensagem (DEC-03).
- **P-06:** migration **0061**: a 0059 está reservada pela Issue #20 e a 0060 pela #22. Se elas não entrarem antes do merge, o buraco no journal precisa ser fechado.
- **P-07:** a rota direta só ganha a aba QA quando a Issue #22 trouxer a Revisão para ela. Nada nesta spec depende da #22.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O ciclo de QA é um **tipo novo do ciclo de revisão**: as mesmas tabelas, a mesma máquina de estados e o mesmo `ReviewCycleStep`, que roda no tick de 1 s do serviço de sessões, parametrizados por um **perfil de ciclo**. Para cada tipo, o perfil define as finalidades das sessões, o caminho do documento de etapa, os valores permitidos por turno, os prompts, a validação do relatório e as checagens de início. O perfil da Revisão reproduz o comportamento atual, e o perfil do QA implementa §7.

O perfil do QA acrescenta dois pontos ao passo:
- o **turno de planejamento**: `etapa: plano` não muda a rodada, só manda o prompt de teste à mesma sessão;
- a **captura de imagens**: ao registrar uma rodada com relatório, o passo lê o relatório já capturado, extrai as citações de imagem, lê os binários do checkout e grava cada uma (ou o motivo da falha) numa tabela nova.

A web ganha a aba QA, que lê um `get` leve a cada 3 s e busca o conteúdo da rodada e do plano sob demanda, e uma rota HTTP que serve as imagens com autorização.

```mermaid
flowchart LR
  UI[Aba QA] -- tasks.qa.get a cada 3 s; content/plan sob demanda --> API[Next /api/trpc]
  UI -- img src --> IMG[/api/qa-images/id]
  API --> DB[(Postgres)]
  IMG --> DB
  W[ReviewCycleStep com perfil QA] -- lê e grava ciclo, rodadas, imagens --> DB
  W -- abre ou manda mensagem --> Q[Sessão de QA: qa-report, qa-execution]
  W -- abre ou manda mensagem --> E[Sessão de Execução]
  Q -- docs/qa/** e qa/etapa.md --> CK[(Checkout)]
  E -- correções e qa/etapa.md --> CK
  W -- lê relatório e capturas --> CK
```

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Perfil de ciclo | tipo `review` ou `qa`: finalidades, documento, valores por turno, prompts, validação do relatório, checagens de início | `application/services/review/cycleProfiles/` (`reviewProfile.ts`, `qaProfile.ts`) | Novo |
| Motor do ciclo | ler o perfil do ciclo em vez das constantes da revisão; turno `qa_plan` sem mudar a rodada | `reviewCycleStep.ts`, `reviewStepTurn.ts`, `reviewStageReader.ts`, `reviewStepActions.ts`, `reviewStepOpen.ts`, `reviewRetryPrompt.ts` | Alterado |
| Início do QA | REQ-002–008, gate de §7.1 | `controllers/qaCycleController.ts`, `application/services/review/qaCycleService.ts`, `qaStartChecks.ts` | Novo |
| Recusa cruzada | REQ-005 no início da revisão | `reviewStartChecks.ts` (`requireNoActiveCycle` sem filtro de tipo) | Alterado |
| Leituras por tipo | todas as leituras da revisão filtram `kind = 'review'` | `drizzleReviewCycleDao.ts`, `drizzleReviewCycleView.ts`, `reviewStageLoader.ts`, `workActivityReads.ts` | Alterado |
| Citações de imagem | extrair e resolver caminhos do relatório (§7.6), função pura | `application/services/review/qaImageRefs.ts` | Novo |
| Captura de imagens | ler binários, conferir assinatura e limite, gravar | `application/services/review/qaImageCapture.ts`; `readBinary` em `CheckoutFileReader` e `FsCheckoutFileReader` | Novo / Alterado |
| DAO de imagens | gravar por rodada, ler com autorização | `application/database/dao/qaImageDao.ts`, `infra/database/dao/review/drizzleQaImageDao.ts` | Novo |
| Skills nas sessões | `qa-report` e `qa-execution` em `FLOW_DEV_SKILLS` | `application/terminal/sessionContext.ts` | Alterado |
| Finalidades | `qa` e `qa_execute` em `SESSION_PURPOSES`; a Execução captura como `review_execute` | `application/terminal/sessionPurposeKind.ts`, `terminalEventIngestion.ts` | Alterado |
| Procedures | `tasks.qa.get`, `start`, `request`, `content`, `plan` | `routers/qa.ts`, `routers/tasks.ts`, `schemas/qa.ts` | Novo / Alterado |
| Rota de imagem | `GET /api/qa-images/[imageId]` | `apps/web/src/app/api/qa-images/[imageId]/route.ts`, `lib/http/qaImageRoute.ts` | Novo |
| Exclusão | apagar `task_qa_images` com o trabalho | `deletionPurge.ts` | Alterado |
| Aba QA | formulário, estado, rodadas, relatório, plano, ações, sessões; leitura a cada 3 s | `features/issues/assigned-work/`: `components/Qa*.tsx`, `hooks/useQaTab.ts`, `qaModel.ts`, `qaCopy.ts` | Novo |
| Markdown com imagens e fluxogramas | variante do renderizador que resolve imagens por um mapa e marca blocos `mermaid`; componente cliente que desenha os blocos | `qaMarkdown.ts`, `components/MermaidBlock.tsx` | Novo |
| Abas | inserir QA depois de Revisão e escolher a aba inicial com ciclo ativo | `OperatorStages.tsx`, `stageTabs.ts` | Alterado |
| Runtime roteirizado | gravar binário de teste (PNG) num passo `write_file` | `infra/terminal/scriptedFileStep.ts` | Alterado |

## 14. Modelo de dados

Migration `0061_qa_cycles.sql`, com `_rollback.sql`, registrada no journal e em `FEATURE_MIGRATIONS` (P-06).

- **`task_review_cycles`:**
  - `kind text not null default 'review'`, com check `kind in ('review','qa')`;
  - o check de `step_role` passa a `review|execute|qa_plan|qa`;
  - os valores de `state` não mudam: num ciclo `qa`, `reviewing` significa Testando;
  - `tasks_folder` guarda a pasta do ciclo (§7.1), e `partial` é sempre `false` em `qa`;
  - o índice único parcial em `(task_id)` para estados não finais **continua sem `kind`**, e é ele que garante REQ-005 no banco;
  - novo índice em `(task_id, kind, started_at desc)` para o gate e para os padrões.
- **`task_review_rounds`:** sem mudança. `verdict`, `report_path` e `report_version_id` servem às rodadas de QA.
- **`task_terminal_sessions`:** o check de `purpose` ganha `qa` e `qa_execute`, e `review_cycle_id` serve aos dois tipos.
- **`task_qa_images`** (nova):
  - `id uuid`, `round_id` (FK para `task_review_rounds`, cascade), `task_id` (FK, cascade) e `project_id` (FK, restrict);
  - `source_path text`: caminho resolvido relativo ao checkout, único junto com `round_id`;
  - `failure text null`, com check `outside|not_found|not_image|too_large|limit`;
  - `content_type text null`, com o check de `task_images`; `byte_size int null` entre 1 e 5.242.880, igual a `octet_length(content)`; `sha256 text null`; `content bytea null`;
  - check de coerência: `failure is null` se e somente se `content is not null`;
  - `created_at`.
- **Dados existentes:** todas as linhas recebem `kind = 'review'`, e nenhuma outra muda.

## 15. Interfaces e contratos

```ts
type QaChoice = SessionChoice; // agente, modelo, esforço, como na Revisão
tasks.qa.get({ projectId, taskId }) => {
  gate: { open: boolean; reason: "review_not_approved" | "review_active" | "qa_active" | null };
  defaults: { qa: QaChoice; executor: QaChoice };
  cycle: null | { id; state; round; revision; stepRole: "qa_plan" | "qa" | "execute";
    qa: QaChoice; executor: QaChoice; failure; stopReason; sessions: { qa; execute };
    pending: boolean; needsAnswer: boolean;
    rounds: { number; verdict: "approved" | "caveats" | "rejected" | null;
      reportPath: string | null; reportVersionId: string | null; at: string | null }[] };
}
tasks.qa.start({ projectId, taskId, requestKey, qa, executor, confirmOpenSessions? })
  => { cycleId }  // CONFLICT: qa_gate_closed | review_cycle_active | qa_cycle_active | qa_sessions_open{count}
tasks.qa.request({ projectId, taskId, cycleId, revision, action: "stop" | "retry" | "accept" | "fix" })
  => { ok: true } // CONFLICT: qa_cycle_changed
tasks.qa.content({ projectId, taskId, cycleId, round }) => {
  report: { markdown: string } | { unavailable: "too_large" | "missing"; path: string };
  images: { sourcePath: string; imageId: string | null; failure: QaImageFailure | null }[] }
tasks.qa.plan({ projectId, taskId, cycleId }) => { documents: { path; group: "journeys" | "charters" | "scenarios" | "other"; markdown }[] }
GET /api/qa-images/:imageId -> 200 bytes | 401 sem sessão | 404 inexistente ou sem acesso
```

- As leituras (`get`, `content`, `plan` e a rota de imagem) exigem leitura do projeto, e `start` e `request` exigem a posse do trabalho, pela `WorkAuthorization` usada na Revisão.
- A rota de imagem repete os cabeçalhos de `task-images/[imageId]`: `nosniff`, CSP `default-src 'none'; sandbox`, `private, max-age=31536000, immutable`.
- Erros seguem `mapTaskError`, com os códigos acima.

## 16. Fluxos principais

1. **Início:** `start` → autorização → gate (último ciclo `review` por `started_at` em `approved|accepted`) → nenhum ciclo não final → sessões abertas (confirmação) → insere o ciclo `kind = 'qa'`, `step_role = 'qa_plan'`, com `tasks_folder` vindo da revisão. Uma violação do índice único vira `qa_cycle_active` ou `review_cycle_active`. Depois, o passo abre a sessão `qa` com o prompt de planejamento.
2. **Rodada:** fim de turno da sessão da vez sem pendência → o perfil lê `{pasta}/qa/etapa.md` (§7.3):
   - `plano` em `qa_plan` → `step_role = 'qa'`, novo `step_started_at` e mensagem de teste;
   - `execute`, `aprovada` ou `ressalvas` → captura do relatório (como a Revisão faz hoje), `report_version_id` e captura de imagens (fluxo 3), tudo na mesma transação da rodada; depois, a transição de §7.1;
   - `qa` vindo da Execução → rodada + 1 e mensagem de reteste.
3. **Captura de imagens:**
   - `qaImageRefs` extrai as citações do conteúdo da versão e resolve cada uma relativa ao diretório do relatório, descartando endereços externos e marcando "outside";
   - para cada uma, na ordem e até 40, `readBinary` confere o caminho real dentro do checkout e o tamanho de no máximo 5 MB, e a assinatura de bytes dá o tipo;
   - cada citação vira uma linha com conteúdo ou com o motivo.
   Falhas de imagem nunca falham a rodada.
4. **Exibição:** `get` a cada 3 s. Ao abrir uma rodada, `content` traz o Markdown e o mapa `sourcePath → imageId|failure`, e `qaMarkdown` resolve cada imagem relativa ao `reportPath`: com id, vira `<img src="/api/qa-images/{id}" loading="lazy">`; sem id, vira texto alternativo com o aviso. Blocos `mermaid` viram um marcador desenhado por `MermaidBlock`, que carrega a biblioteca dinamicamente no cliente.

## 17. Decisões técnicas

### DEC-01 — QA como tipo do ciclo de revisão
- **Decisão:** coluna `kind` em `task_review_cycles` e um perfil por tipo no motor existente.
- **Alternativas consideradas:**
  - tabelas `task_qa_cycles`/`task_qa_rounds` com uma cópia do motor (~1.100 linhas em 26 arquivos): duplica a máquina de estados, a recuperação e as correções de falha que a Revisão acumulou (review-001 a 004 da Issue #9 e a correção do `step_started_at` da #22);
  - tabelas novas com um motor genérico: o mesmo esforço de generalizar, mais a migração do motor para tabelas novas.
- **Consequências:** o índice único sem `kind` garante REQ-005 no banco. Em compensação, toda leitura da revisão precisa filtrar `kind = 'review'` (V-12), e uma mudança no motor afeta os dois tipos. O nome `task_review_cycles` fica mais largo que o conceito.

### DEC-02 — Capturas copiadas para o banco ao fim da rodada
- **Decisão:** o serviço de sessões copia as imagens citadas para `task_qa_images` quando registra a rodada, e a web as serve de lá.
- **Alternativas consideradas:**
  - ler do worktree na hora: exige web e serviço na mesma máquina e perde as imagens com a remoção do worktree (Issue #20), contra REQ-037;
  - reaproveitar `task_images`: essa tabela é das imagens enviadas por pessoas para Issues e mensagens, com outro ciclo de vida e outra deduplicação.
- **Consequências:** o banco cresce até 200 MB por rodada no pior caso (NFR-04); as imagens somem só com o trabalho.

### DEC-03 — Planejar e testar em dois turnos da mesma sessão
- **Decisão:** a rodada 1 começa com `/flow-dev:qa-report`. Quando o documento diz `plano`, a mesma sessão recebe `/flow-dev:qa-execution`.
- **Alternativas consideradas:**
  - um prompt só, que encadeia as duas skills: com `disable-model-invocation: true` (P-05), o modelo não invoca a segunda;
  - tirar essa marca das cópias injetadas: as cópias divergiriam do original, e a skill passaria a disparar sozinha em outras sessões.
- **Consequências:** um valor e um `step_role` a mais; a sessão de QA mantém o contexto do plano ao testar.

### DEC-04 — Documento de etapa na pasta do ciclo
- **Decisão:** `{pasta}/qa/etapa.md`, ao lado de `reviews/etapa.md`.
- **Alternativa considerada:** `docs/qa/etapa.md` fica na árvore viva compartilhada entre trabalhos e entraria em conflito em branches paralelas.
- **Consequências:** o documento vai para o Git com o trabalho, como o da Revisão.

### DEC-05 — Renderizador próprio da aba QA
- **Decisão:** uma variante de `artifactMarkdown` que resolve imagens por um mapa fechado e marca os blocos `mermaid`. A aba Artefatos não muda (§9).
- **Alternativa considerada:** mudar o renderizador comum, o que levaria imagens a todos os documentos, coisa que não foi pedida e que abre a pergunta sobre quais caminhos servir.
- **Consequências:** dois renderizadores com a mesma base de escape e links.

### DEC-06 — Fluxogramas com a dependência `mermaid` já declarada
- **Decisão:** `mermaid` (^12, já em `apps/web/package.json` e sem uso) carregada dinamicamente no cliente, com `securityLevel: "strict"` e `htmlLabels: false`.
- **Alternativa considerada:** mostrar o código, contra "por completo" na decisão da operadora.
- **Consequências:** custo de carregamento só na aba QA.

### DEC-07 — Sem as ações `qa_*` da 0042
- **Decisão:** não usar `task_execution_actions` nem `task_execution_runs.qa_result`.
- **Motivo:** são da etapa CompozyOS removida e não têm leitor nem escritor vivos, como a 0041 na Issue #9.

### DEC-08 — Veredito mapeado pela sessão
- **Decisão:** o prompt manda a sessão traduzir o `Verdict` para o documento de etapa (§7.3), e o Flow Dev não analisa o relatório.
- **Alternativa considerada:** ler a linha `Verdict` do relatório; isso depende do formato do template da skill, que pode mudar.
- **Consequências:** é o mesmo contrato da Revisão (DEC-02 dela). O risco de mapeamento errado fica em §21.

## 18. Segurança, privacidade e permissões

- **Autorização no servidor:** `WorkAuthorization` em cada procedure. A rota de imagem resolve `imageId → task_id` e checa a leitura do projeto na mesma consulta; sem acesso, responde 404, para não revelar a existência (REQ-046).
- **Leitura do checkout:** `readBinary` repete a contenção de `FsCheckoutFileReader.read`, com `realpath` e `isInside`, para impedir travessia e links simbólicos (B-04). Só o passo do ciclo lê, e só caminhos citados no relatório da rodada.
- **Conteúdo:** o tipo vem da assinatura dos bytes, e a resposta não permite execução (CSP `sandbox`, `nosniff`). O Markdown continua escapado (NFR-02), e um `src` só existe para ids da rodada.
- **Privacidade:** capturas podem mostrar dados da conta de QA. A regra de `docs/qa/README.md` de não usar dados de produção continua valendo, e o acesso às imagens é o mesmo do trabalho.

## 19. Observabilidade

O log do ciclo (`reviewLog.ts`) ganha `kind` em todas as linhas e o evento `qa_images_captured`, com ciclo, rodada, total, guardadas e falhas por motivo (NFR-06).

## 20. Migração, rollout e reversão

- **Ordem:** migration 0061, depois a API e o serviço de sessões, depois a web. Sem flag: a aba só aparece com uma revisão aprovada.
- **Reversão:** o rollback apaga `task_qa_images`, ciclos `kind = 'qa'` (com rodadas por cascade) e sessões `qa`/`qa_execute` (ou desvincula, como a 0053), e então restaura os checks e remove `kind`. Ciclos de revisão ficam intactos (V-13).

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Generalizar o motor quebra a Revisão | média | alto | suíte da Revisão inalterada e verde; V-12 prova o filtro por tipo; perfil da Revisão com os mesmos textos e prompts |
| Consumo alto: rodadas de browser longas, sem limite | alta | médio | "Parar QA" sempre disponível; retestes limitados aos bugs, às jornadas tocadas e a uma vizinha (§7.5) |
| A sessão mapeia o `Verdict` errado ou não cita as capturas com a sintaxe de imagem | média | médio | prompt explícito; sem citação, o relatório aparece sem imagens; sem prova automática (§22) |
| O app do projeto não sobe, ou o Codex num modo restrito impede subir o app ou o browser | média | médio | `bloqueada` com motivo e "Tentar de novo"; REQ-016 cobre a sessão que não grava |
| A `qa-execution` roda a suíte completa a cada rodada (Passo 8) e alonga o turno | alta | baixo | aceito: é a regra da skill |
| Banco cresce com capturas | baixa | médio | limites de §7.6; apagadas com o trabalho |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

A base é a skill `software-testing`. O Vitest roda em `packages/api` (unitário e `test:integration` com Postgres descartável real) e em `apps/web` (Testing Library); o Playwright roda em `apps/web/e2e`, com `e2e:prepare`, GitHub falso e worker de sessões.

- **Fronteiras reais:**
  - Postgres onde constraint, transação e consulta são o risco: o índice único entre tipos, `request_key`, o check de coerência das imagens e a exclusão;
  - o motor do ciclo, a entrega de mensagens e a retomada já existentes;
  - o sistema de arquivos de um checkout temporário para `readBinary` (links simbólicos, tamanho e assinatura);
  - a autorização real na rota de imagem.
- **Dublês:**
  - o runtime roteirizado no lugar de Claude e Codex, gravando `qa/etapa.md`, relatórios e PNGs pequenos;
  - relógio controlado;
  - temporizador falso na leitura periódica;
  - a `mermaid` substituída por um dublê nos testes de componente (o desenho real fica no e2e).
- **Oráculos:** vêm de §7.3–§7.6 e dos textos de §7.4, nunca do código.
- **Jornada crítica:** V-11.
- **Sem prova automática:**
  - se a `qa-report` e a `qa-execution` reais, com Claude e com Codex, gravam o documento e citam as capturas como §7.5 pede;
  - se o app do projeto real sobe pelo `docs/qa/README.md`;
  - o custo real de uma rodada.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | §7.3, REQ-010–016, B-01 | valor de outro turno aceito; documento antigo aceito; relatório repetido ou fora de `docs/qa/reports/` aceito; `bloqueada` sem motivo quebra | função pura (perfil QA) | seis valores × turnos; gravação antes da vez ou por outra sessão; relatório igual ao da rodada anterior; "..", fora da pasta; `motivo` ausente → "motivo não informado" |
| V-02 | §7.1, REQ-021–026, REQ-018 | transição proibida; `plano` muda a rodada; "Tentar de novo" muda a rodada | regras puras | estados × ações para `kind = qa`; `plano` mantém a rodada; rodada 9 → 10 sem limite |
| V-03 | §7.5, DEC-03 | prompt sem `{bloqueio}`; reteste sem o comando no início; caminho inválido aceito; substituta recebe o prompt errado | regras puras | textos exatos dos sete prompts; substituta antes e depois de `plano`; caminho inválido recusado |
| V-04 | US-01 cen. 1–4, REQ-001–008, B-13 | QA inicia sem revisão aprovada; dois ciclos ativos; padrões errados; não operadora inicia | controller, serviço e Postgres real | gate aberto e fechado (Revisando, Parada, revisão nova depois de QA); padrão das sessões e do último QA; `qa_sessions_open` com contagem; mesma chave, mesmo ciclo; corrida de dois inícios → um ciclo; revisão recusada com QA ativo; FORBIDDEN |
| V-05 | US-02 cen. 1–3, REQ-010–014, REQ-018 | sessão nova a cada rodada; planejamento repetido no reteste; sessões vivas no fim | passo do ciclo, DAOs, entrega e retomada reais, Postgres real, runtime roteirizado | plano → teste → Reprovada → Execução → reteste → Aprovada com 2 sessões; aprovado na rodada 1 sem abrir a Execução; ressalvas → Pedir correção → rodada 2 nas mesmas sessões; um tick por transição |
| V-06 | US-02 cen. 4, REQ-015–017, REQ-019–020, B-12 | ciclo avança com pendência; segue depois de falha; não para sem posse | como V-05 | `bloqueada` com motivo; turno sem documento; pergunta pendente segura o ciclo; sessão interrompida; posse perdida; planejamento refeito |
| V-07 | REQ-040, §7.6, NFR-01, B-03–B-06 | travessia ou link simbólico lido; extensão aceita sem assinatura; limite ignorado; duplicata gravada duas vezes; falha de imagem derruba a rodada | `qaImageRefs` puro + `readBinary` em checkout temporário + Postgres real | relativo ao relatório; `http` ignorado; `..` e link simbólico → `outside`; texto `.png` → `not_image`; 5 MB + 1 byte → `too_large`; 45 citações → 40 + 5 `limit`; mesma citação → 1 linha; arquivo ausente → `not_found`; rodada registrada mesmo com todas as falhas |
| V-08 | REQ-045–046, NFR-01, §18 | imagem servida sem sessão ou a quem não vê o trabalho; 403 revela existência; cabeçalhos ausentes | rota real + controller + Postgres real | 401 sem sessão; 404 para outro projeto e id inexistente; 200 com `nosniff`, CSP e cache; membro com leitura acessa |
| V-09 | REQ-031–034, REQ-037, NFR-02, NFR-05, B-02, B-07–B-10 | imagem fora da rodada recebe `src`; HTML cru passa; fluxograma inválido quebra a página; plano vazio sem aviso | `qaMarkdown` puro + componentes com `mermaid` dublê | imagem com id → `<img>` com alt; sem id → alt + motivo; alt vazio → "Captura {k} da rodada {n}"; `<script>` escapado; bloco `mermaid` → marcador; erro de desenho → código; plano agrupado; textos de plano vazio e relatório grande |
| V-10 | US-03, US-04 (tela), REQ-030, REQ-035–036, REQ-045, §7.2, §7.4, NFR-03 | tela parada até recarregar; conteúdo rebaixado a cada 3 s; botão errado; membro com controles | hook e componentes, com temporizador falso e API falsa | relê a cada 3 s até o estado final; `content` buscado uma vez por versão; estados × botões; confirmações; textos de §7.4; membro sem controles; estado da aba |
| V-11 | US-01–03 ponta a ponta, REQ-034 | partes desconectadas; imagem não chega ao navegador; fluxograma não desenha | Playwright, app, serviço de sessões, runtime roteirizado, banco de teste | com revisão aprovada no seed, inicia o QA; vê o plano com o fluxograma desenhado, "Reprovada" com a captura visível, Executando e "Aprovado na rodada 2" sem recarregar |
| V-12 | §9, DEC-01, REQ-005 | ciclo de QA aparece na Revisão, na lista Em andamento ou nos padrões da Revisão | Postgres real + leituras existentes | `tasks.review.get` ignora QA; padrões da Revisão ignoram QA; `workActivityReads` ignora QA; suíte da Revisão sem mudança |
| V-13 | §14, §20, REQ-041, B-14, DEC-07 | migração quebra ciclos antigos; rollback deixa lixo; exclusão esquece imagens; skills não injetadas | Postgres real + builder de contexto | migrar com ciclos `review` existentes (todos `kind = review`); rollback com ciclos de QA e imagens; exclusão apaga imagens; contexto da sessão contém `qa-report` e `qa-execution`; `task_execution_*` intocadas |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test` verde.
- `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` e depois o spec do V-11 verde no Playwright.
- `pnpm build` verde, porque há rota nova.
- Nenhum `[PRECISA ESCLARECER]` e a spec atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma. As decisões de produto foram tomadas pela operadora em 2026-11-28 (ver Histórico).

## Sugestões fora do escopo

- **Mostrar a etapa QA na lista Em andamento** (estágio "QA" com rodada e estado): hoje a lista vai continuar mostrando "Revisão aprovada" durante um QA (§9).
- **Revisão automática depois das correções do QA:** as correções da Execução não passam por uma nova spec-conformance; uma rodada de revisão no fim do QA fecharia esse buraco.
- **Imagens também na aba Artefatos:** o mesmo renderizador poderia servir os relatórios de QA lá.

## Histórico

- 2026-11-29 — Na quebra em tarefas, a operadora decidiu: um ".." na citação de imagem só é recusado se o caminho resolvido sair do checkout (§7.6, NFR-01); a rota de imagem responde 401 sem sessão e 404 sem acesso (REQ-046, §15); arquivo existente mas ilegível conta como "arquivo não encontrado" (§7.6).
- 2026-11-28 — Criação da spec. Decisões da operadora: mostrar o plano e os relatórios com as capturas; QA depois da Revisão e opcional; QA testa e Execução corrige; aprovação pelo veredito da skill (`ready` = Aprovado, `ready with blocked items` = ressalvas, `not ready` = Reprovado); sem limite de rodadas; todas as rotas, depois de revisão aprovada; a sessão de QA sobe o app; capturas copiadas para o banco, com o mesmo acesso do trabalho.
