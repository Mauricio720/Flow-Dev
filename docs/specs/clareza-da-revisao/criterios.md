# Clareza dos documentos da etapa de Review — Issue #45

Rota: execução direta. A Issue pede para a Review o mesmo trabalho que a Issue #40 fez no QA. Decisões da operadora (2026-12-10):
- entram o relatório de cada rodada e os lotes de correção dela; `correcoes-NNN.md` fica de fora;
- a rodada mostra em destaque o veredito, o motivo, a contagem por gravidade, os achados em cartões e "O que depende de você";
- em Rodadas fica a lista das rodadas e só a escolhida aberta, como no QA;
- nos relatórios antigos aparece o que existir.

As seções são lidas do Markdown do relatório na API, como `qa.content` faz para o QA. O pedido à sessão de revisão não muda.

## Critérios de aceite

- **CA-01** (Objetivo: forma mais prática de visualizar): A sub-aba Rodadas da Review lista as rodadas da mais nova para a mais antiga, com o número, o veredito ou "Em andamento" e o horário. Uma rodada com veredito e relatório pode ser escolhida. A rodada mais recente com relatório abre por padrão e a escolhida fica marcada (`aria-current`). Só a rodada escolhida aparece aberta abaixo da lista. O link com o nome do arquivo (`review-001.md`) e o visualizador genérico saem desta sub-aba.
- **CA-02** (Contexto: exibição "bagunçada e confusa"): A rodada aberta começa pelo veredito ("Aprovada", "Aprovada com ressalvas" ou "Reprovada"), lido do banco. Logo abaixo vêm o motivo, que é o texto do relatório entre o título "Veredito" e a seção seguinte sem a tabela de contagens, e a contagem dos achados por gravidade, por exemplo "Bloqueante 1 · Menor 2", só com as gravidades que têm pelo menos 1 achado. Quando a rodada não tem achados, aparece "Nenhum achado nesta rodada." no lugar da contagem.
- **CA-03** (Pendência "o que destacar": achados): Cada achado do relatório (`### B-1 (Bloqueante) — título`, e o mesmo para Importante e Menor) vira um cartão recolhido com o ID, a gravidade e o título. Os cartões seguem a ordem Bloqueante, Importante e Menor e, dentro da gravidade, a ordem do relatório. Ao abrir um cartão aparecem "Onde", "Problema" e "Correção esperada", só as partes que existem no achado.
- **CA-04** (Pendência "o que destacar": pendências do operador): Quando o relatório tem a seção "O que depende de você", o texto dela aparece com esse título depois dos achados. Quando ela falta e o relatório tem "Atualizações de spec a discutir", essa seção aparece no lugar, com o título original. O título é reconhecido em qualquer nível, sem diferença de maiúsculas e acentos.
- **CA-05** (Pendência "quais documentos": lotes): Os lotes de correção da rodada aparecem dentro dela, depois do resumo e antes do relatório completo. Cada lote mostra o nome, a complexidade, o estado, os achados e o agente, como hoje. Uma rodada sem lotes não mostra o bloco.
- **CA-06** (Objetivo: relatório completo acessível): O relatório inteiro fica num bloco recolhido por padrão, com o rótulo "Ver relatório completo". O caminho do arquivo aparece dentro do bloco como detalhe discreto. O Markdown é exibido como no visualizador atual, com o frontmatter fora do corpo.
- **CA-07** (Pendência "relatórios antigos"): Num relatório sem alguma das partes (motivo, achados no formato `### X-N (Gravidade) — título` ou a seção de pendências), só a parte ausente é omitida, sem mensagem de erro. O veredito e os lotes continuam aparecendo.
- **CA-08** (Estados de carregamento e falha): Enquanto o conteúdo da rodada carrega, aparece uma mensagem de carregamento num `role="status"`. Se a leitura falha, aparece uma mensagem de conteúdo indisponível num `role="alert"`. Se o relatório não foi capturado ou passa de 1 MB, aparecem o veredito e a mensagem correspondente, sem resumo, achados nem bloco recolhido.
- **CA-09** (Permissões): Quem pode ver a etapa de Review lê o conteúdo da rodada, com a mesma checagem de acesso de `review.get`. Quem não tem acesso ao projeto recebe o mesmo erro de `review.get` e `qa.content` (`access_revoked`, FORBIDDEN). Um pedido para um trabalho fora do projeto, um ciclo que não é de Review ou uma rodada inexistente é recusado com `task_unavailable`. Nada novo é editável.
- **CA-10** (Mesma etapa nas duas rotas): A Review da execução direta mostra as rodadas da mesma forma (CA-01 a CA-08).
- **CA-11** (Comportamento que não muda): A sub-aba Progresso, a barra de ações (Iniciar, Parar, Tentar de novo, Aceitar ressalvas, Pedir correção), o ciclo de rodadas, os prompts das sessões, o cálculo do veredito e a leitura dos lotes continuam como estão. A sub-aba que abre por padrão também não muda.

## Testes previstos

- reviewReportSummary.test.ts: extrai o motivo sem a tabela de contagens do relatório `publicacao-review-001.md` (CA-02)
- reviewReportSummary.test.ts: extrai os achados B/I/M com ID, gravidade, título, "Onde", "Problema" e "Correção esperada" e os ordena por gravidade e pela ordem do relatório (CA-03)
- reviewReportSummary.test.ts: um achado sem "Onde" volta sem esse campo e sem erro (CA-03, CA-07)
- reviewReportSummary.test.ts: lê "O que depende de você" e, quando ela falta, "Atualizações de spec a discutir", com o título original e sem diferença de nível, maiúsculas e acentos (CA-04)
- reviewReportSummary.test.ts: o fixture `legacy-review-001.md` e um relatório sem "Veredito" nem achados devolvem só as partes existentes (CA-07)
- reviewReportSummary.test.ts: um relatório "Aprovado" sem achados devolve uma lista vazia (CA-02)
- review-content.test.ts (integração, Postgres real): `review.content` devolve o Markdown da versão capturada da rodada, com o motivo, os achados e as pendências (CA-02, CA-03, CA-04)
- review-content.test.ts: relatório não capturado devolve `missing` e relatório acima de 1 MB devolve `too_large` (CA-08)
- review-content.test.ts: pessoa sem acesso ao projeto recebe `access_revoked` (FORBIDDEN), e trabalho fora do projeto, ciclo que não é de Review e número de rodada inexistente recebem `task_unavailable` (CA-09)
- review-content.test.ts: numa Review da execução direta, devolve o conteúdo da rodada do mesmo jeito (CA-10)
- ReviewRoundList.test.tsx: lista da mais nova para a mais antiga, abre a mais recente com relatório, marca a escolhida e troca ao clicar; uma rodada "Em andamento" não pode ser escolhida (CA-01)
- ReviewRoundList.test.tsx: não há mais botão com o nome do arquivo do relatório (CA-01)
- ReviewRoundSummary.test.tsx: mostra o veredito, o motivo e "Bloqueante 1 · Menor 2"; sem achados, mostra "Nenhum achado nesta rodada." (CA-02)
- ReviewFindingCard.test.tsx: o cartão começa recolhido com ID, gravidade e título, e ao abrir mostra só as partes existentes (CA-03)
- ReviewRoundSummary.test.tsx: mostra "O que depende de você" ou "Atualizações de spec a discutir" e, sem essas seções, não mostra nenhuma das duas (CA-04, CA-07)
- ReviewRounds.test.tsx: os lotes ficam dentro da rodada aberta, entre o resumo e o relatório completo; uma rodada sem lotes não mostra o bloco (CA-05)
- ReviewFullReport.test.tsx: o bloco "Ver relatório completo" começa recolhido e, ao abrir, mostra o caminho e o Markdown sem o frontmatter no corpo (CA-06)
- ReviewFullReport.test.tsx: estados de carregamento (`status`), falha (`alert`), `missing` e `too_large`, cada um sem resumo nem bloco recolhido (CA-08)
- ReviewSubTabs.test.tsx e ReviewStageContent.test.tsx: ajustados para o novo conteúdo de Rodadas; a sub-aba Progresso e a escolha da sub-aba padrão continuam como estão (CA-01, CA-11)
- ReviewStageDirect.test.tsx: na execução direta, Rodadas mostra a lista e o resumo da rodada (CA-10)
- Os testes atuais de ReviewBar, ReviewConfirm, ReviewRetryField, ReviewBatchList e do ciclo de revisão na API continuam passando sem mudança (CA-11)
- direct-execution-review.spec.ts (e2e): em Rodadas, a rodada aberta mostra o veredito e os achados, "Ver relatório completo" abre o relatório e não há link com o nome do arquivo (CA-01, CA-02, CA-03, CA-06)

## Fora do escopo

- O registro `correcoes-NNN.md` e qualquer outro documento além do relatório da rodada.
- Uma lista dos achados do ciclo inteiro: os IDs dos achados recomeçam a cada rodada.
- Mostrar em destaque a "Verificação executada", "Conformidade com a spec", "Regras do projeto", "Divergências" ou o "Prompt de correção": continuam só no relatório completo.
- Mudanças no pedido à sessão de revisão, no template do relatório, no ciclo, nas ações, no veredito ou na leitura dos lotes.
- A sub-aba Progresso e o visualizador genérico de artefatos usado em outras telas.
- Migration ou mudança no banco.
