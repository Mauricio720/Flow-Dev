# Critérios — Issue #72: experiência mais objetiva e sequencial nos documentos do trabalho

Rota: Execução direta. Decisões da operadora (2026-12-27): uma etapa por vez, com trilha numerada e salto livre; a sequência vale para specs, tarefas, Revisão e QA; cada etapa mostra uma ideia principal e o resto em "Ver mais"; etapa sem conteúdo continua na trilha e diz que não há; experiências antigas só são refeitas por clique; reabrir começa sempre na primeira etapa. Ajuste da operadora no mesmo dia: os critérios de aceite e os demais documentos da execução direta também ganham a experiência.

Termos: *documento* é a spec (inclui PRD e Tech Spec), o conjunto de tarefas, uma tarefa, os critérios de aceite (`criterios.md`) ou o relatório de uma rodada de Revisão, de revisão da execução direta (`revisao.md`), de QA ou de Regressão. *Etapa* é uma parte da sequência de leitura. *Trilha* é a lista numerada das etapas. *Formato antigo* é a experiência completa gerada sem etapas.

| Documento | Sequência |
|---|---|
| Spec | Objetivo → O que muda → Como fica → Regras → O que depende de você → Cobertura |
| Tarefas (conjunto e cada uma) | Objetivo → Passos → O que muda → O que depende de você → Como se prova |
| Critérios de aceite | Objetivo → O que muda → O que será aceito → O que depende de você → Como se prova |
| Revisão, revisão da execução direta, QA e Regressão | Resultado → O que deu errado → O que depende de você → O que foi conferido |

## Critérios de aceite

### Parte 1 — Sequência (Issue: "mais objetiva e sequencial")

- **CA-01** — Toda experiência nova de um documento segue a sequência do seu tipo na tabela acima, com esses nomes e nessa ordem, seja qual for a ordem devolvida pelo agente.
- **CA-02** — A experiência mostra uma etapa por vez, com a trilha numerada no topo, a etapa atual identificada, a posição ("Etapa 2 de 6") e os botões Anterior e Próxima. A primeira não tem Anterior e a última não tem Próxima.
- **CA-03** — A pessoa pode ir direto a qualquer etapa pela trilha, sem passar pelas outras. A trilha e os botões funcionam por teclado, e ao trocar de etapa o foco vai para o início dela.
- **CA-04** — Abrir um documento começa sempre na primeira etapa. Alternar entre Experiência e Texto na mesma visita mantém a etapa em que a pessoa estava.
- **CA-05** — Uma etapa para a qual o documento não traz nada continua na trilha e mostra uma frase própria dizendo isso, como "Nenhuma decisão depende de você.".

### Parte 2 — Objetivo da spec e dos critérios (Issue: "entender o objetivo principalmente das specs")

- **CA-06** — A etapa Objetivo da spec e dos critérios de aceite mostra uma frase em destaque com o objetivo e quatro respostas curtas: Problema, Para quem, Resultado e Fica de fora. Cada parte leva à evidência no documento; a resposta que o documento não traz aparece como "O documento não diz.".
- **CA-07** — Na spec, a prévia de telas fica em "Como fica", depois de Objetivo e O que muda. "O que muda" compara hoje e depois.

### Parte 3 — Objetividade (Restrição: "mais objetiva")

- **CA-08** — Cada etapa com conteúdo abre com uma frase de resumo e um único conteúdo principal. Os demais conteúdos da etapa, inclusive ilustrações, ficam fechados em "Ver mais", com a quantidade, e abrem ali mesmo.
- **CA-09** — "Tudo o que a fonte diz" e "Limites da leitura" continuam disponíveis em qualquer etapa, fechados e fora da sequência; nenhuma afirmação deixa de ser consultável.

### Parte 4 — Conferência e falha

- **CA-10** — Se o documento sustenta uma etapa e a explicação chega sem ela, ou se falta a etapa inicial, a composição é recusada e pedida outra vez uma única vez, com o motivo. Uma etapa só é aceita como vazia quando a explicação a declara vazia e nenhuma afirmação lida é do assunto dela.
- **CA-11** — Se a segunda composição também falhar, vale o comportamento atual: a leitura parcial, ou a experiência que já existia, com o motivo e "Tentar de novo".

### Parte 5 — Experiências já geradas (decisão da operadora)

- **CA-12** — Uma experiência no formato antigo continua abrindo inteira, como hoje, sem gasto automático da assinatura. Ela ganha um aviso e o botão "Gerar no novo formato", em todo tipo de documento que já tinha experiência (spec, tarefas, Revisão e QA).
- **CA-13** — Quem pode ler o trabalho pode usar o botão; quem não pode é recusado. Dois cliques, ou duas pessoas ao mesmo tempo, geram um só pedido.
- **CA-14** — Durante a geração, a experiência antiga continua aberta e o botão some. Pronta a nova, ela a substitui e o botão não volta. Se falhar, a antiga permanece, com o motivo e "Tentar de novo".
- **CA-15** — Uma experiência já no novo formato não pode ser gerada de novo pelo mesmo conteúdo, e nenhum outro botão de geração aparece nos documentos.

### Parte 6 — Documentos da execução direta (ajuste da operadora)

- **CA-18** — Os critérios de aceite, o relatório da revisão da execução direta e o relatório da Regressão ganham experiência pelo mesmo motor, só com o texto guardado pelo Flow Dev, na sequência da tabela.
- **CA-19** — A geração é automática e segue as regras dos outros documentos: cada versão nova dos critérios, inclusive após um pedido de ajuste, pede a sua e descarta a anterior que ainda estiver na fila; cada rodada registrada de revisão da execução e de Regressão pede a do relatório, inclusive as que não aprovam. Um documento anterior a esta entrega gera uma única vez, ao ser aberto.
- **CA-20** — Em "Documentos da sessão", o `criterios.md` e o `revisao.md` aparecem com o nome "Critérios de aceite" e "Revisão da execução · rodada N" e têm a alternância "Experiência | Texto". O relatório tem a mesma alternância na etapa de revisão da execução, e o da Regressão, na etapa de Regressão, sempre na rodada escolhida.
- **CA-21** — O cartão de aprovação dos critérios na conversa continua com o texto completo, "Aprovar" e o pedido de ajuste. Aprovar, pedir ajuste, corrigir e avançar não esperam pela experiência nem são bloqueados por ela, e uma falha ao pedi-la não impede a captura nem o registro da rodada.
- **CA-22** — Leitura, geração e "Tentar de novo" desses documentos exigem poder ler o trabalho, e documento de outro trabalho ou projeto é recusado sem devolver texto. Excluir a Issue apaga também as experiências deles.

### Parte 7 — O que não muda

- **CA-16** — O menu Skill Human (skills, rules e instruções) mantém a composição livre, a página única e os botões atuais. A geração automática, a alternância "Experiência | Texto" e o bloco de veredito, achados e bugs de Revisão e QA continuam como hoje, assim como o veredito e as contagens da revisão da execução e da Regressão.
- **CA-17** — Em 390×844, a trilha e as etapas não causam rolagem horizontal da página; em 1440×900, a experiência mantém pelo menos 1.100 px.

## Testes previstos

- `packages/api/src/application/comprehension/profiles/profiles.test.ts` — spec, tarefa, critérios, revisão, QA e Regressão declaram a sequência da tabela; skill, rule, instrução e genérico não declaram nenhuma → CA-01, CA-16, CA-18
- `packages/api/src/application/comprehension/composition/checkSteps.test.ts` — etapas fora de ordem saem na ordem do tipo; etapa desconhecida ou repetida não passa → CA-01
- `packages/api/src/application/comprehension/composition/checkSteps.test.ts` — etapa ausente com afirmações do assunto e etapa inicial ausente são recusadas com o motivo; etapa declarada vazia sem afirmações do assunto é aceita → CA-05, CA-10
- `packages/api/src/application/comprehension/composition/checkSteps.test.ts` — o objetivo da spec e dos critérios exige a frase e aceita resposta ausente; resposta com afirmação inexistente não passa → CA-06
- `packages/api/src/application/comprehension/composition/verifyComposition.test.ts` — perfil sem sequência é conferido como hoje → CA-16
- `packages/api/src/application/comprehension/contract/compositionSchema.test.ts` — o schema aceita as etapas e respeita os limites do provedor → CA-01
- `packages/api/src/infra/comprehension/comprehensionPrompts.test.ts` — a composição recebe a sequência do tipo, com a prévia de telas em "Como fica"; perfil sem sequência não recebe etapas → CA-01, CA-07, CA-16
- `packages/api/src/application/services/comprehension/comprehensionPipeline.test.ts` — composição sem uma etapa sustentada é pedida outra vez uma única vez; a segunda recusa encerra com falha → CA-10, CA-11
- `packages/api/test/work-document-reformat.test.ts` — formato antigo abre inteiro, é identificado como antigo e não gera pedido ao abrir → CA-12
- `packages/api/test/work-document-reformat.test.ts` — quem lê o trabalho gera no novo formato; quem não lê é recusado; dois pedidos ao mesmo tempo viram um → CA-13
- `packages/api/test/work-document-reformat.test.ts` — a antiga permanece durante a geração e após uma falha; pronta a nova, ela a substitui; no novo formato não há outro pedido → CA-14, CA-15
- `packages/api/test/work-document-retry.test.ts` — "Tentar de novo" continua como hoje → CA-11, CA-15
- `packages/api/test/work-document-direct.test.ts` — critérios, relatório da revisão da execução e da Regressão resolvem o texto guardado, o título e o perfil certos, cada rodada com a sua versão → CA-18
- `packages/api/test/work-document-direct.test.ts` — duas versões seguidas dos critérios deixam só a última na fila; cada rodada registrada, aprovada ou não, pede uma experiência; documento antigo gera uma vez ao abrir → CA-19
- `packages/api/test/work-document-direct.test.ts` — erro ao pedir a experiência não impede a captura dos critérios nem o registro das rodadas → CA-21
- `packages/api/test/work-document-direct.test.ts` — quem não lê o trabalho e documento de outro trabalho ou projeto são recusados sem texto na resposta → CA-22
- `packages/api/test/issue-deletion-comprehension.test.ts` — excluir a Issue apaga as experiências dos novos documentos → CA-22
- `apps/web/src/features/issues/assigned-work/sessionDocumentsModel.test.ts` — critérios e revisão da execução recebem o nome e o documento certos; outros `.md` continuam só em texto → CA-20
- `apps/web/src/features/issues/assigned-work/components/ExecutionReviewReport.test.tsx` e `RegressionReport.test.tsx` — o relatório da rodada oferece a alternância, com veredito e contagens visíveis nos dois modos → CA-16, CA-20
- `apps/web/src/features/issues/assigned-work/components/CriteriaCard.test.tsx` — o cartão mantém o texto e as ações sem depender da experiência → CA-21
- `apps/web/src/features/comprehension/components/steps/StepReading.test.tsx` — mostra uma etapa por vez, com trilha, posição, Anterior e Próxima; salta pela trilha; funciona por teclado e move o foco → CA-02, CA-03
- `apps/web/src/features/comprehension/components/steps/StepReading.test.tsx` — etapa vazia mostra a frase própria → CA-05
- `apps/web/src/features/comprehension/components/steps/StepReading.test.tsx` — Objetivo mostra a frase e as quatro respostas com evidência, e "O documento não diz." na ausente → CA-06
- `apps/web/src/features/comprehension/components/steps/StepReading.test.tsx` — só o conteúdo principal vem aberto; "Ver mais" informa a quantidade e abre os demais; os blocos da fonte e dos limites continuam em qualquer etapa → CA-08, CA-09
- `apps/web/src/features/comprehension/components/ExperienceSections.test.tsx` — experiência sem etapas continua em página única → CA-12, CA-16
- `apps/web/src/features/issues/assigned-work/components/DocumentReading.test.tsx` — começa na primeira etapa e mantém a etapa ao alternar com o Texto → CA-04
- `apps/web/src/features/issues/assigned-work/components/DocumentReading.test.tsx` — "Gerar no novo formato" aparece só no formato antigo, some durante a geração e dá lugar a "Tentar de novo" na falha → CA-12, CA-14, CA-15
- `apps/web/e2e/work-documents.spec.ts` — uma spec abre no Objetivo, avança, salta pela trilha, mostra a evidência e mantém a etapa ao alternar com o Texto; larguras em 1440×900 e 390×844 → CA-02, CA-03, CA-04, CA-06, CA-17
- `apps/web/e2e/work-documents.spec.ts` — nos documentos da sessão, os critérios de aceite geram sozinhos e abrem na experiência, no Objetivo → CA-19, CA-20

Sem prova automática: se a nova sequência deixa o objetivo mais claro com um agente real, se o agente resume bem cada etapa e quanto da assinatura cada geração consome.

## Fora do escopo

- Mudar o menu Skill Human ou a forma como skills, rules e instruções são explicadas.
- Mudar como os agentes escrevem spec, critérios, tarefas e relatórios, ou o modo Texto.
- Refazer sozinho as experiências antigas, ou refazer várias de uma vez.
- Lembrar a etapa entre visitas ou marcar etapas como lidas.
- Exigir a leitura das etapas para aprovar a spec ou executar qualquer ação.
- Criar novos tipos de módulo, mudar os limites de ilustrações ou regerar os exemplos de desenvolvimento.
- Instruções de Teste manual, que já têm tela própria com ações, e o relatório de Publicação, que é um arquivo interno e não aparece na tela.
- Planejamento, planos de QA, documentos de bugs, `etapa.md`, `correcoes-NNN.md` e outros `.md` da sessão, que continuam só em texto.
