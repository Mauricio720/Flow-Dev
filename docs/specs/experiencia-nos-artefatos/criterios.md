# Critérios — Issue #66: experiência do Skill Human nos artefatos das etapas

Rota: Execução direta. Decisões da operadora (2026-12-26): a experiência complementa o Markdown; entram Spec, Tarefas, Revisão e QA; a geração é automática, sem botão Gerar; as afirmações vêm só do próprio documento; cada tipo tem foco próprio e forma livre; a experiência aparece primeiro na aba e não participa da aprovação.

Termos: *documento* é a spec, o conjunto de tarefas (`_tasks.md` e todos os `task_NN.md`), uma tarefa ou o relatório de uma rodada de Revisão ou de QA. *Experiência* é o resultado do motor da Issue #64 para uma versão do documento.

## Critérios de aceite

### Parte 1 — Mesmo mecanismo nas quatro etapas (Objetivo e Restrições)

- **CA-01** — Spec, conjunto de tarefas, tarefa, relatório de Revisão e relatório de QA geram experiência pelo mesmo motor do Skill Human (leitura, composição, conferência, ilustrações e limites), cada um com o perfil do seu tipo: spec, tarefa, revisão e QA. O menu Skill Human, seus botões e sua lista continuam como hoje.
- **CA-02** — A fonte da experiência é só o texto do próprio documento, na versão guardada pelo Flow Dev, sem depender da pasta local. Cada evidência abre o trecho desse documento. Um documento com mais de 200 KB não gera: a aba mostra o motivo e o texto.
- **CA-03** — O Markdown continua sendo gerado e lido como hoje. Tarefas, vereditos, achados, bugs e ações das etapas continuam vindo dele.

### Parte 2 — Geração automática (Objetivo: "sejam criados")

- **CA-04** — Toda versão nova de uma spec capturada pede a experiência sozinha. Se o pedido de uma versão anterior da mesma spec ainda está na fila, ele é descartado; um pedido já em execução termina.
- **CA-05** — Quando as tarefas são geradas ou refeitas e o conjunto fica legível, a experiência do conjunto é pedida sozinha. Mudanças feitas pela execução do plano (caixas marcadas, registro de execução) não pedem outra nem marcam a atual como antiga; a tela avisa que ela explica o plano e que a situação atual está na lista de tarefas.
- **CA-06** — Toda rodada de Revisão e de QA que registra veredito com relatório pede a experiência desse relatório sozinha, inclusive as reprovadas.
- **CA-07** — Abrir um documento sem experiência e sem pedido começa a geração sozinha, uma única vez. Isso vale para cada tarefa e para documentos anteriores a esta entrega. Nada é gerado em massa ao atualizar o Flow Dev, e abrir um documento cuja geração falhou não dispara outra.
- **CA-08** — Uma falha ao pedir a experiência não impede a captura do documento, o registro da rodada nem o avanço da etapa.

### Parte 3 — Falha e permissão

- **CA-09** — Uma geração automática que falha é repetida uma vez pelo próprio Flow Dev. Se falhar de novo, a aba mostra o motivo e "Tentar de novo". Nesses documentos não aparecem Gerar, Gerar de novo, Atualizar nem Cancelar.
- **CA-10** — Quem pode ler o trabalho vê a experiência, dispara a geração ao abrir e pode tentar de novo. Quem não pode ler o trabalho, ou pede um documento de outro trabalho ou projeto, é recusado, e nenhuma parte do texto é devolvida.
- **CA-11** — A geração usa o agente "Skill Human" das Configurações do projeto e o login padrão da máquina. Excluir a Issue apaga também as experiências, os pedidos e as imagens dos documentos dela.

### Parte 4 — Tela (Considerações de produto)

- **CA-12** — O documento aberto em Spec, Tarefas, Revisão e QA tem a alternância "Experiência | Texto", operável por teclado. Com a experiência pronta, a aba abre nela; sem ela, abre no texto, com o andamento ou o motivo da falha. A tela não troca sozinha de modo enquanto a pessoa lê.
- **CA-13** — Quando sai uma versão nova da spec, a experiência anterior continua disponível com "A fonte mudou" até a nova ficar pronta, para todos que leem o trabalho, inclusive quem não tinha aberto a anterior.
- **CA-14** — Em Revisão e QA, a experiência é a da rodada escolhida. O veredito, os achados, os bugs e as decisões da rodada continuam visíveis nos dois modos.
- **CA-15** — Com a experiência aberta, a área passa dos 768 px e chega a pelo menos 1.100 px em janela de 1440×900; ao voltar para o texto, retoma a largura atual. Em 390×844 a página não rola na horizontal.
- **CA-16** — Nenhuma ação das etapas (gerar tarefas, aceitar ressalvas, corrigir, publicar) espera pela experiência, avisa sobre ela ou é bloqueada por ela.

## Testes previstos

- `packages/api/test/work-document-source.test.ts` — cada tipo de documento resolve o texto guardado, o título e o perfil certos, sem pasta local → CA-01, CA-02
- `packages/api/test/work-document-source.test.ts` — documento com mais de 200 KB volta bloqueado e não gera → CA-02
- `packages/api/test/work-document-source.test.ts` — versão gravada pela execução do plano não muda a fonte do conjunto nem da tarefa; tarefas refeitas mudam → CA-05
- `packages/api/test/work-document-access.test.ts` — quem lê o trabalho vê, gera e tenta de novo; quem não lê e documento de outro trabalho ou projeto são recusados, sem texto na resposta → CA-10
- `packages/api/test/work-document-capture.test.ts` — duas versões seguidas da spec deixam só a última na fila; um pedido em execução é mantido → CA-04
- `packages/api/test/work-document-capture.test.ts` — tarefas geradas pedem uma experiência do conjunto; captura da execução do plano não pede nenhuma → CA-05
- `packages/api/test/work-document-capture.test.ts` — erro ao pedir a experiência não desfaz a versão capturada → CA-08
- `packages/api/test/work-document-rounds.test.ts` — rodadas aprovada e reprovada de Revisão e de QA pedem a experiência do relatório; erro no pedido não impede o registro da rodada → CA-06, CA-08
- `packages/api/test/work-document-opening.test.ts` — abrir sem experiência pede uma vez, mesmo com duas aberturas ao mesmo tempo; com falha anterior, não pede → CA-07
- `packages/api/test/work-document-retry.test.ts` — falha é repetida uma vez e depois fica com o motivo; "Tentar de novo" cria outro pedido; o agente usado é o do Skill Human → CA-09, CA-11
- `packages/api/test/work-document-view.test.ts` — com versão nova em geração, uma pessoa que nunca abriu a anterior a recebe com "A fonte mudou" → CA-13
- `packages/api/test/issue-deletion-comprehension.test.ts` — excluir a Issue apaga experiências, pedidos e imagens dos documentos dela e mantém os de outro trabalho e os do menu Skill Human → CA-11
- `packages/api/test/comprehension-requests.test.ts` e `comprehension-view.test.ts` — testes atuais do Skill Human continuam passando → CA-01
- `apps/web/src/features/issues/assigned-work/components/DocumentReading.test.tsx` — abre na experiência pronta e no texto quando não está pronta; não troca de modo sozinha quando fica pronta; alternância por teclado → CA-12
- `apps/web/src/features/issues/assigned-work/components/DocumentReading.test.tsx` — abrir sem experiência chama a geração uma vez; em geração e pronta não há botão; na falha há só "Tentar de novo" → CA-07, CA-09
- `apps/web/src/features/issues/assigned-work/components/DocumentReading.test.tsx` — conjunto de tarefas mostra o aviso sobre a situação atual → CA-05
- `apps/web/src/features/issues/assigned-work/components/SpecStage.test.tsx`, `TasksStage.test.tsx`, `ReviewRounds.test.tsx` e `QaDocuments.test.tsx` — cada etapa oferece a alternância do documento certo e mantém veredito, achados e bugs nos dois modos → CA-03, CA-12, CA-14
- `apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx` — com a experiência em geração ou com falha, as ações das etapas continuam disponíveis → CA-16
- `apps/web/src/features/comprehension/components/ComprehensionPanel.test.tsx` — no menu Skill Human, os botões atuais continuam → CA-01
- `apps/web/e2e/work-documents.spec.ts` — abrir uma spec sem experiência gera sozinha; ao reabrir, a experiência aparece primeiro, uma evidência abre o trecho, a alternância volta ao texto e a largura muda; em 390×844 não há rolagem horizontal → CA-02, CA-07, CA-12, CA-15

Sem prova automática: se a experiência de cada tipo explica melhor que o Markdown e quanto da assinatura cada geração consome.

## Fora do escopo

- Regressão, Teste manual, revisão da execução direta, Planejamento e Publicação.
- Plano de QA e documentos de bugs: continuam só em texto; a experiência de QA é a do relatório da rodada.
- Mudar como os agentes escrevem spec, tarefas e relatórios, ou substituir o Markdown.
- Ler outros documentos, o código ou a Issue como fonte da experiência.
- Escolher uma versão antiga da spec e ver a experiência dela: o seletor de versões continua valendo para o texto.
- Usar a conta escolhida para o trabalho na geração, ou criar configuração para ligar e desligar a geração automática.
- Mudar os módulos, o limite de ilustrações ou a aparência da experiência criados na Issue #64.
