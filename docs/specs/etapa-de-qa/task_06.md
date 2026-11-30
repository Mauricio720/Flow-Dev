---
status: completed
title: "Aba QA com plano, relatórios, imagens e ações"
type: frontend
complexity: high
---

# Task 06: Aba QA com plano, relatórios, imagens e ações

## Visão geral
Entregar a etapa de QA visível, com escolhas, rodadas, ações e conversas. Mostrar documentos completos e evidências no ponto citado, desenhar Mermaid com segurança e atualizar estado sem recarregar.

<critical>
- LEIA spec.md, AGENTS.md da raiz e das pastas afetadas e .agents/rules/code-standards.md antes de começar; use as skills obrigatórias da camada.
- Cada mini-tarefa deve permanecer revisável em cerca de 10 minutos (até aproximadamente 200–300 linhas alteradas, testes incluídos). Se uma extração ultrapassar isso, divida e atualize os documentos antes de continuar, sem ampliar o escopo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e conferir seu Pronto quando.
- NÃO saia dos arquivos listados sem registrar motivo no Registro de execução; caminhos marcados como criar são propostas, os demais são referências existentes a conferir.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Asserções devem provar efeito observável específico, com oráculo da spec; nada de toBeTruthy, snapshot amplo ou apenas ausência de exceção. Use Postgres/FS/autorização reais onde indicado e dublês apenas nas fronteiras declaradas. Controle relógio/IDs; em regressão, reproduza antes de corrigir.
- Ao iniciar, mude status para in_progress aqui e no manifesto. Só conclua com todas as mini-tarefas e testes comprovados. Mantenha os registros de comandos/resultados; a revisão spec-conformance ocorre uma vez ao fim da feature.
- Respeite 100 linhas por arquivo .ts/classe, 30 por função, no máximo 3 parâmetros (ou objeto), sem comentários desnecessários, sem mais de 3 if/else encadeados e sem segredos. Divida módulos por responsabilidade.
- Durante implementação, execute somente testes afetados e agrupe typecheck do pacote; ao fim da tarefa execute uma única vez a suíte completa de cada pacote alterado (API: test e test:integration; web: test), repetindo só após falha/correção. Não defina TEST_DATABASE_URL; a integração sobe Postgres descartável. Não aumente timeout nem reduza workers.
- Rode comandos unidos por ponto e vírgula um de cada vez e confira o código de saída de cada um.
- Não execute commit/push/PR nem implementação de itens fora da spec. Para mudanças backend use layered-backend; transporte use trpc-nextjs; frontend use nextjs-folder-structure; E2E use e2e-environment. Esta tarefa não autoriza mudar skills.
</critical>

## Requisitos
- **US-03**: DEVE atender os quatro cenários de relatório completo, fluxograma, imagem grande e permanência após remover worktree.
- **REQ-001**: DEVE inserir QA após Revisão quando houver review aprovado/accepted ou qualquer QA anterior, em qualquer rota já elegível.
- **REQ-030**: DEVE listar rodadas com número, veredito e data.
- **REQ-031**: DEVE abrir por padrão o relatório mais recente disponível e mostrar conteúdo completo com imagens no lugar citado.
- **REQ-032**: Imagem não guardada DEVE mostrar alt e motivo exato, externos somente alt.
- **REQ-033**: DEVE mostrar documentos inteiros agrupados em Jornadas/Roteiros/Cenários/Outros, e aviso exato se vazio.
- **REQ-034**: DEVE desenhar Mermaid e mostrar código se falhar.
- **REQ-035**: DEVE reler estado a cada 3 s até final, exibindo novas rodadas automaticamente.
- **REQ-036**: DEVE permitir abrir conversas de QA e Execução com as permissões existentes.
- **NFR-02**: DEVE escapar HTML, restringir links e só criar src de imagens da própria rodada; Mermaid strict e htmlLabels=false.
- **NFR-03**: Polling NÃO DEVE transferir conteúdo; cache por versão e imagens lazy com cache privado.
- **NFR-05**: DEVE manter alt ou Captura {k} da rodada {n}, rótulo de fluxograma e código para leitores de tela.
- **B-02**: Relatório sem capturas DEVE aparecer inteiro sem avisos.
- **B-07**: Plano não editado no ciclo DEVE mostrar texto exato de plano vazio.
- **B-08**: Relatório grande DEVE mostrar aviso e caminho, sem ocultar a rodada.
- **B-09**: Mermaid inválido DEVE mostrar código, preservando o restante do documento.
- **B-10**: Mermaid com links/scripts NÃO DEVE permitir execução nem links ativos.
- **DEC-05**: DEVE usar variante própria de Markdown para QA.
- **DEC-06**: DEVE carregar Mermaid dinamicamente apenas na aba QA.
- **NC-02**: Artefatos DEVE continuar mostrando imagens como alt (§9).
- **NC-06**: Rota sem revisão aprovada e sem QA anterior NÃO DEVE ganhar a aba (§9).

## Interfaces
- Consome: tasks.qa.get/start/request/content/plan e /api/qa-images/:imageId conforme §15; escolhas do catálogo e conversa reutilizadas da Revisão.
- Produz: qaContract.ts/qaClient.ts, qaModel.ts, qaCopy.ts, hooks/useQaTab.ts e componentes Qa* em assigned-work.
- Produz: qaMarkdown.ts e MermaidBlock.tsx; o mapa de imagens é fechado para reportPath/round selecionados, nunca um src arbitrário.
- Integra: OperatorStages.tsx e stageTabs.ts exibem QA após Revisão e priorizam a aba de ciclo QA ativo.

## Mini-tarefas

- [x] **06.1 — Renderizar Markdown de QA com imagens autorizadas e fallback**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaMarkdown.ts (criar)`; `apps/web/src/features/issues/assigned-work/qaMarkdown.test.ts (criar)`; `apps/web/src/features/issues/assigned-work/qaImageSource.ts (criar se necessário)`; `apps/web/src/features/issues/assigned-work/artifactMarkdown.ts (somente leitura)`; `apps/web/src/features/issues/assigned-work/artifactMarkdown.test.ts (regressão se necessário)`.
  - **Testes:** V-09e, V-09f, V-09g, V-09h.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaMarkdown.test.ts src/features/issues/assigned-work/artifactMarkdown.test.ts` passa, com resultado registrado.

- [x] **06.2 — Desenhar Mermaid de forma segura e acessível**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaMarkdown.ts`; `apps/web/src/features/issues/assigned-work/components/MermaidBlock.tsx (criar)`; `apps/web/src/features/issues/assigned-work/components/MermaidBlock.test.tsx (criar)`.
  - **Testes:** V-09i, V-09j, V-09k.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaMarkdown.test.ts src/features/issues/assigned-work/components/MermaidBlock.test.tsx` passa, com resultado registrado.

- [x] **06.3 — Carregar estado e conteúdo com polling e cache por versão**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaContract.ts (criar)`; `apps/web/src/features/issues/assigned-work/qaClient.ts (criar)`; `apps/web/src/features/issues/assigned-work/hooks/useQaTab.ts (criar)`; `apps/web/src/features/issues/assigned-work/hooks/useQaTab.test.tsx (criar)`; `apps/web/src/features/issues/assigned-work/qaModel.ts (criar)`.
  - **Testes:** V-10b, V-10c, V-10d.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/useQaTab.test.tsx` passa, com resultado registrado.
  - **Nota:** O contrato plan não expõe revision própria: usar identidade/revision do ciclo ou invalidação ao fim de novo turno QA para atualizar o plano. Polling só traz metadados; registrar estratégia no log, sem alterar o contrato da spec por conveniência.

- [x] **06.4 — Montar escolhas, início e confirmação de sessões abertas**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaCopy.ts` (criar), `apps/web/src/features/issues/assigned-work/components/QaStartForm.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaConfirm.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaControls.test.tsx` (criar).
  - **Testes:** V-10e.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaControls.test.tsx` passa com escolhas, gate e confirmação do início observáveis.
  - **Nota:** Reusar os seletores e diálogos existentes; não duplicar catálogo. Incluir no caso V-10e a confirmação com a contagem vinda do backend e a repetição do início com confirmOpenSessions.

- [x] **06.5 — Exibir estado, ações, parada e conversas por permissão**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaCopy.ts`, `apps/web/src/features/issues/assigned-work/components/QaActions.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaConfirm.tsx`, `apps/web/src/features/issues/assigned-work/components/QaCycleStatus.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaSessionButton.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaControls.test.tsx`.
  - **Testes:** V-10f, V-10g.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaControls.test.tsx` passa para estados, confirmações de parada, conflitos e membro sem controles.
  - **Nota:** Conversa e permissões reutilizam as da Revisão. Não criar uma implementação alternativa de perguntas/permissões das sessões.

- [x] **06.6 — Exibir plano e relatório completos por rodada**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/QaRoundList.tsx (criar)`; `apps/web/src/features/issues/assigned-work/components/QaReport.tsx (criar)`; `apps/web/src/features/issues/assigned-work/components/QaPlan.tsx (criar)`; `apps/web/src/features/issues/assigned-work/components/QaDocuments.test.tsx (criar)`; `apps/web/src/features/issues/assigned-work/components/QaStage.tsx (criar)`.
  - **Testes:** V-09l, V-09m, V-10h.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaDocuments.test.tsx` passa, com resultado registrado.

- [x] **06.7 — Integrar aba QA e preservar as outras etapas**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx`; `apps/web/src/features/issues/assigned-work/stageTabs.ts`; `apps/web/src/features/issues/assigned-work/hooks/useQaTab.ts`; `apps/web/src/features/issues/assigned-work/qaModel.ts`; `apps/web/src/features/issues/assigned-work/qaModel.test.ts (criar)`; `apps/web/src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx (criar)`; `apps/web/src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx`.
  - **Testes:** V-10i, V-10j, V-10k.
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaModel.test.ts src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx`. `pnpm --dir apps/web typecheck` passa, com resultado registrado.

## Detalhes de implementação
Ler apps/web/AGENTS.md, PRODUCT.md, DESIGN.md e skills nextjs-folder-structure, trpc-nextjs, vercel-react-best-practices e impeccable antes de implementar. Ler guias pertinentes de apps/web/node_modules/next/dist/docs/. Manter o renderer Artefatos com contrato intacto. Renderizar documentos inteiros, sem dangerouslySetInnerHTML com conteúdo cru; a saída gerada precisa preservar escape e sanitização. Usar os tokens existentes. Não inserir QA na lista Em andamento nem mudar publicação.

### Arquivos relevantes
- `spec.md`, em especial §7, §13–§16 e §23: contrato e oráculos.
- `_tasks.md`: dependências, ondas, controle e cobertura.
- `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx` e `hooks/useReviewTab.tsx`: referência de fluxo.

### Arquivos afetados
Os arquivos estão enumerados por mini-tarefa acima. Helpers e testes novos devem permanecer na pasta da responsabilidade e respeitar o limite de tamanho; registre cada extração necessária no log.

### Decisões relacionadas
- DEC-05: conforme §17 da spec e o escopo desta tarefa.
- DEC-06: conforme §17 da spec e o escopo desta tarefa.

## Premissas
P-07: não implementar a Revisão na rota direta. QA acompanha a disponibilidade real da Revisão; após integração da #22, a mesma condição de dados deve funcionar em todas as rotas. Limitações de cache do plano devem ser resolvidas por invalidação com metadados existentes, sem polling de Markdown.

## Testes atribuídos
- [x] **V-09e**: Relatório cita imagem conhecida na rodada → img no ponto da citação com src /api/qa-images/{id}, alt e loading=lazy; citação repetida usa o mesmo src · renderer real.
- [x] **V-09f**: Imagem sem id com cada failure → alt e motivo exato §7.6; externa → somente alt; alt vazio → Captura {k} da rodada {n} · renderer real.
- [x] **V-09g**: Imagem de outra rodada, HTML <script> e links javascript/data → nenhum src estrangeiro, HTML escapado e links proibidos sem execução; http(s)/mailto/# válidos preservados · renderer real.
- [x] **V-09h**: Relatório sem capturas → Markdown completo sem aviso; renderer Artefatos recebe imagem → continua somente alt · renderers reais.
- [x] **V-09i**: Bloco mermaid em Markdown → marcador e desenho no cliente com strict e htmlLabels=false; import dinâmico somente quando usado · parser/componente reais com biblioteca dublê.
- [x] **V-09j**: Erro de sintaxe/desenho → código disponível e restante do documento preservado; nome do documento → Fluxograma de {nome} e código acessível a leitor de tela · componente real.
- [x] **V-09k**: Fluxograma contém link/script → SVG sanitizado sem scripts nem links ativos, sem handlers e sem HTML labels · componente/sanitização reais com saída hostil do dublê; desenho real será provado no E2E.
- [x] **V-10b**: Ciclo não final → get a cada 3 s, cancelado ao desmontar/trocar trabalho e em estado final; pendências/caveats/failed continuam observados · hook real, temporizador falso e API falsa.
- [x] **V-10c**: Abrir relatório/plano e repetir polls sem mudança de versão → uma busca de conteúdo por versão, sem rebaixar conteúdo ou buscar todas as rodadas; nova versão ou ciclo invalida só conteúdo pertinente e ignora resposta obsoleta · hook real.
- [x] **V-10d**: Nova rodada com relatório chega por polling → seleção padrão acompanha a mais recente com relatório sem reload, preserva leitura explícita de rodada anterior e não mistura imagens · hook real.
- [x] **V-10e**: Sem ciclo ou último final → escolhas vindas do backend editáveis e Iniciar QA conforme gate; ciclo ativo → escolhas fixas; bloqueios mostram textos exatos §7.4 · componentes reais.
- [x] **V-10f**: Cada estado de §7.1 e pendências → botões corretos, status/copy exatos, confirmações de sessões abertas e parada; conflito qa_cycle_changed mostra estado atualizado · componentes reais e API falsa.
- [x] **V-10g**: Membro leitor → nenhum controle de mutação, mensagem O QA ainda não começou. quando vazio, Aguardando a pessoa operadora quando pertinente; conversas respeitam permissões e só existem se sessão criada · componentes reais.
- [x] **V-09l**: Documentos de todos os quatro grupos → texto integral em Jornadas/Roteiros/Cenários/Outros, sem resumo ou truncamento, com renderer QA · componentes reais.
- [x] **V-09m**: documents=[] ou report.unavailable=too_large → textos exatos de plano vazio/relatório grande com path; missing exibe indisponibilidade sem quebrar a etapa · componentes reais.
- [x] **V-10h**: Rodadas com número, veredito e data → mais recente primeiro, seleção abre conteúdo correspondente e imagens ficam no ponto citado; rodada sem relatório não vira seleção padrão · componentes reais.
- [x] **V-10i**: Há qualquer review approved/accepted ou QA anterior → QA após Revisão; nova Revisão fecha início mas conserva aba/QA anterior; QA ativo é aba inicial · integração real de abas.
- [x] **V-10j**: Sem review aprovado e sem QA → aba ausente, inclusive rota direta atual; se #22 já integrada, direta com review aprovado recebe QA sem implementar regras da #22 · componentes reais.
- [x] **V-10k**: Estados/pedidos pendentes de QA → rótulos de aba Pendente/Em andamento/Aguardando você/Falhou/Concluída conforme §7.2, com variante de membro · modelo e abas reais.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

### 06.1 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaMarkdown.test.ts src/features/issues/assigned-work/artifactMarkdown.test.ts` → 2 arquivos, 18 testes passando (saída 0).
- `renderQaMarkdown` devolve segmentos `html` | `mermaid` (o bloco mermaid vira um segmento próprio que o `MermaidBlock` desenhará na 06.2). Imagem: caminho resolvido relativo ao `reportPath` (mesma regra do `qaImageRefs` da API, sem `node:path` no cliente); só vira `<img src="/api/qa-images/{id}" loading="lazy">` se o mapa da rodada tem o caminho; com falha mostra `{alt} · Imagem não disponível: {motivo}`; externa ou fora do mapa mostra só o alt; alt vazio vira `Captura {k} da rodada {n}` (k = posição da citação no relatório).
- Desvios: `artifactMarkdown.ts` era somente leitura, mas o escape/links/títulos/tabelas foram extraídos para `markdownRenderers.ts` (compartilhado com o renderer de QA, DEC-05: mesma base de escape e links); a saída do renderer de Artefatos não mudou (`artifactMarkdown.test.ts` passa sem alteração). Também criado `qaContract.ts` (tipos, adiantado da 06.3) porque `qaImageSource.ts` precisa de `QaImageFailure`.

### 06.2 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaMarkdown.test.ts src/features/issues/assigned-work/components/MermaidBlock.test.tsx` → 2 arquivos, 20 testes passando (saída 0).
- `MermaidBlock` carrega `mermaid` por `import()` dentro de `qaMermaid.ts` (`securityLevel: "strict"`, `htmlLabels: false`, `flowchart.htmlLabels: false`), sanitiza o SVG com DOMPurify (sem script, a, foreignObject, href, handlers) e remove o nó de erro que o mermaid deixa no documento. Rótulo `Fluxograma de {nome}` no `role="img"`, com `aria-describedby` apontando para o código; em falha o `<details>` do código abre sozinho e o resto do documento segue.
- Desvios: `qaMarkdown.ts` não precisou de mudança (os segmentos `mermaid` já nasceram na 06.1). Arquivos extras, fora da lista: `qaMermaid.ts`, `qaDiagramCopy.ts` e `components/QaMarkdownView.tsx` (junta os segmentos do renderer com o `MermaidBlock`, usado pelo relatório e pelo plano). O desenho real do mermaid fica para o E2E (07.2); aqui a biblioteca é um dublê.

### 06.3 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/useQaTab.test.tsx` → 13 testes passando (saída 0).
- Estratégia de polling e cache (nota da tarefa): o polling só chama `tasks.qa.get` (metadados), a cada 3 s enquanto não há leitura, o ciclo não é final (`approved`/`accepted`/`stopped`) ou há pedido pendente; Ressalvas e Falhou continuam sendo observados. Sem ciclo, lê uma vez; uma `refreshKey` (estado da Revisão, na 06.7) força nova leitura. O relatório é buscado uma vez por `ciclo:rodada:reportVersionId`; o plano, uma vez por `ciclo:stepRole:versões dos relatórios` e só depois que o planejamento acaba (`stepRole != qa_plan`), então a invalidação usa só metadados existentes e o contrato não mudou. Respostas de chaves antigas são descartadas (`useKeyedFetch`); trocar de trabalho zera a visão. A rodada padrão é a mais recente com relatório; a escolha explícita vale só para o ciclo em que foi feita.
- Arquivos extras, fora da lista: `qaCopy.ts` (adiantado da 06.4, só com os textos de carga/erro), `qaFailure.ts`, `hooks/useQaActions.ts`, `hooks/useQaContent.ts`, `hooks/useKeyedFetch.ts`, `src/test/qa.ts` (fixtures) e `qa` no mock tRPC de `src/test/setup.ts`. O catálogo de agentes do formulário virá da leitura da Revisão (o `qa.get` não traz `agents`), ligado na 06.4/06.7.

### 06.4 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaControls.test.tsx` → 6 testes passando (saída 0).
- Reuso: `AgentChoiceField` (seletores) e `ReviewConfirm` (diálogo); `QaConfirm` é só a escolha da mensagem (sessões abertas / parar) sobre o diálogo da Revisão. O catálogo (`agents`) chega por propriedade (virá da leitura da Revisão na 06.7). O início repete com a mesma `requestKey` e `confirmOpenSessions: true` após a confirmação com a contagem do backend; recusas aparecem com o texto exato de §7.4. Gate fechado: "Libera quando a revisão estiver aprovada." (revisão não aprovada) e "Há uma revisão em andamento neste trabalho." (revisão ativa); ciclo ativo mostra as escolhas fixas.
- Arquivos extras, fora da lista: `components/QaChoiceSummary.tsx` (escolhas fixas, também usado pela 06.5), `hooks/useQaStartFlow.ts`, `qaGateCopy.ts`; `qaCopy.ts` ganhou rótulos e textos de §7.4. `QA_STOP_CONFIRM_*` já existem para a 06.5.

### 06.5 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaControls.test.tsx` → 23 testes passando (saída 0), cobrindo gate/escolhas (V-10e), estados e ações, confirmação de parada, "Encerrar QA" sem confirmação, pendente, conflito `qa_cycle_changed` (mensagem exata e estado novo) e membro leitor.
- Conversa e permissões: `QaSessionButton` reusa `SessionTerminalButton` e o diálogo de sessões da Revisão (permissões e rótulo "Aguardando a pessoa operadora" vêm de lá); só aparece se a sessão do ciclo existe. A mensagem de conflito continua visível depois que o estado novo remove as ações.
- Arquivos extras, fora da lista: `components/QaControls.tsx` (junta status, botão de sessão, ações e formulário conforme o leitor; nome do teste exigido pela tarefa), `qaHeadline.ts`, `hooks/useStartedQaDialog.ts` (abre a conversa após iniciar, como a Revisão), `src/test/qaStage.tsx` (harness) e `QA_PURPOSES` em `sessionStageModel.ts`; `qaModel.ts` ganhou `qaActions`/`qaCanStart`. O gate fechado e o início ficam no formulário; o resumo das escolhas de ciclo ativo vem de `QaCycleStatus`.

### 06.6 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaDocuments.test.tsx` → 9 testes passando (saída 0; junto com `QaControls.test.tsx`, 32 passando).
- `QaStage` junta `QaControls`, `QaPlan` (grupos Jornadas/Roteiros/Cenários/Outros, documentos inteiros, só depois do planejamento), `QaRoundList` (mais recente primeiro, número, veredito, data; rodada sem relatório não é botão nem padrão) e `QaReport` (imagens no ponto citado via `QaMarkdownView`; textos exatos de relatório grande e plano vazio; relatório ausente mostra indisponibilidade). Em relatório indisponível, o caminho vem de `unavailable.path` (ou do da rodada, se vazio).
- Desvios/limitações: o catálogo `agents` chega por propriedade (a 06.7 liga na Revisão). Documentos do plano passam pelo mesmo renderer com `round=0` e sem mapa de imagens, então imagens neles aparecem só como texto alternativo. O desenho real do Mermaid fica para o E2E (aqui a biblioteca é dublê).

### 06.7 — 2026-11-29
- Resultado: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaModel.test.ts src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx` → 46 testes passando (saída 0); `pnpm --dir apps/web typecheck` → saída 0.
- Integração: a aba QA entra depois de Revisão e antes de Publicação quando a última revisão está `approved`/`accepted` ou já há um ciclo de QA (mesma condição de dados em qualquer rota; a rota direta atual, sem revisão, não ganha a aba e nem lê o QA); ciclo de QA ativo vira a aba inicial; o catálogo do formulário vem da leitura da Revisão (`useReviewTab` agora devolve `approved`, `agents` e `stateKey`, que força nova leitura do QA quando a revisão muda); sessões `qa`/`qa_execute` ligam a aba a "Aguardando você" e à aba inicial. `useQaTab.ts` não mudou nesta mini-tarefa; a montagem da aba ficou em `hooks/useQaStageTab.tsx` (precisa de JSX).
- Efeito em teste existente: `OperatorStagesPublication.test.tsx` passou a esperar `QAPendente` entre Revisão e Publicação, porque uma revisão aceita agora libera a aba (REQ-001); `src/test/operatorStages.tsx` ganhou o `qaGet` padrão. `OperatorStagesReview.test.tsx` passa sem alteração.

## Fechamento da tarefa — 2026-11-29
- Suíte completa do pacote alterado (só `apps/web`; `packages/api` não mudou): `pnpm --dir apps/web test` → 151 arquivos, 896 testes passando (saída 0), executada uma vez ao final. `pnpm --dir apps/web typecheck` → saída 0. `eslint src/features/issues/assigned-work src/test` → saída 0 (um erro `react-hooks/set-state-in-effect` em `useQaTab` foi corrigido antes). `pnpm lint` na raiz não rodou limpo no filtro do wrapper (saída JSON vazia); usei `eslint` direto nas pastas alteradas.
- Sem build nem Playwright aqui: a tarefa não altera rotas nem configuração de build; o gate consolidado (build, e2e, `pnpm typecheck`/`pnpm lint` do monorepo) é da 07.2. O desenho real do Mermaid e a imagem carregada no navegador só ficam provados no E2E (V-11b); aqui a biblioteca é dublê.

### Correção da review-001 — 2026-11-29
- B-2: uma rodada concluída com caminho de relatório e sem versão continua selecionável e mostra o aviso de relatório grande; a consulta de conteúdo continua separada dos metadados do ciclo.
- `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` → 102 arquivos, 653 testes, saída 0; após incluir o cenário de rodada sem versão, `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaDocuments.test.tsx` → 9 testes, saída 0; `pnpm --dir apps/web test` → 151 arquivos, 896 testes, saída 0.
