---
schema_version: "compozy.tasks/v2"
workflow: etapa-de-qa
graph:
  nodes:
    - id: task_01
      file: task_01.md
    - id: task_02
      file: task_02.md
    - id: task_03
      file: task_03.md
    - id: task_04
      file: task_04.md
    - id: task_05
      file: task_05.md
    - id: task_06
      file: task_06.md
    - id: task_07
      file: task_07.md
  edges:
    - from: task_01
      to: task_02
    - from: task_01
      to: task_03
    - from: task_02
      to: task_04
    - from: task_03
      to: task_04
    - from: task_04
      to: task_05
    - from: task_05
      to: task_06
    - from: task_06
      to: task_07
---

# Tarefas: Etapa de QA

> **Spec:** [spec.md](spec.md) · **Data:** 2026-11-29 · **Total:** 7 tarefas, 33 mini-tarefas, 99 casos automatizados, 6 ondas.

## Objetivo
Entregar QA opcional após a Revisão, com planejamento e retestes automáticos, relatório completo, fluxogramas e capturas persistentes na etapa.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Testes | Status |
|---|---|---|---|---|---|---|
| [01 — Persistência por tipo e isolamento da Revisão](task_01.md) | backend | high | — | 4/4 | 10 | completed |
| [02 — Perfis do ciclo, documento de etapa e prompts de QA](task_02.md) | backend | high | 01 | 5/5 | 21 | completed |
| [03 — Captura segura e persistência das imagens da rodada](task_03.md) | backend | high | 01 | 4/4 | 11 | completed |
| [04 — Início e condução automática do ciclo de QA](task_04.md) | backend | high | 02, 03 | 7/7 | completed |
| [05 — Leitura do plano, relatórios e rota autenticada de imagens](task_05.md) | backend | high | 04 | 4/4 | 10 | completed |
| [06 — Aba QA com plano, relatórios, imagens e ações](task_06.md) | frontend | high | 05 | 7/7 | 19 | completed |
| [07 — Jornada automatizada de QA e gates da feature](task_07.md) | test | high | 06 | 2/2 | 3 | completed |

## Grafo e ondas
```mermaid
flowchart LR
  T01[01 Persistência e isolamento] --> T02[02 Perfis e prompts]
  T01 --> T03[03 Captura de imagens]
  T02 --> T04[04 Ciclo automático]
  T03 --> T04
  T04 --> T05[05 Conteúdo e rota]
  T05 --> T06[06 Aba QA]
  T06 --> T07[07 E2E e gates]
```

| Onda | Tarefas liberadas | Resultado |
|---|---|---|
| 1 | 01 | Schema e leituras compatíveis com dois tipos |
| 2 | 02 e 03 | Perfis e captura preparados em arquivos separados |
| 3 | 04 | Fatia P1 de QA operante pelo backend |
| 4 | 05 | Conteúdo e bytes acessíveis com autorização |
| 5 | 06 | Fatia P1 completa na tela |
| 6 | 07 | Jornada integrada e gates finais |

**Podem rodar em paralelo:** 02 e 03 após 01: 02 trabalha em perfis/prompts/contexto; 03 em leitura binária/extração/DAO de imagem. Combinar mudanças de fakes compartilhados se algum implementar CheckoutFileReader; nenhuma outra tarefa está liberada antes dos nós antecedentes. Não há implementação nesta rodada.

## Como executar (controle)
Veja progresso e próxima mini-tarefa: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/etapa-de-qa`.

1. Aguarde a revisão deste plano pela operadora. Depois escolha uma tarefa pending com todas as dependências completed. A primeira é **01.1**.
2. Em uma sessão nova, peça “implemente a mini-tarefa 01.1 de docs/specs/etapa-de-qa/task_01.md” ou uma tarefa inteira. Atualize status aqui e no arquivo para in_progress.
3. Implemente somente a mini-tarefa escolhida com seus testes. Confira cada Pronto quando, marque [x] após sucesso e registre comando/resultado/desvios; preserve a separação entre prova automática e risco sem prova.
4. Uma tarefa só passa a completed quando todas as suas mini-tarefas e critérios de sucesso estiverem comprovados. Atualize a tabela e siga a próxima tarefa liberada.
5. Quando todas estiverem completed, execute **spec-conformance** uma vez sobre a feature inteira; grave o relatório em reviews/ e o veredito na seção abaixo. Não criar reviews por tarefa.
6. Se reprovada, execute o prompt de correção do relatório e repita a revisão final. Só encerrar com aprovação, ou ressalvas explicitamente aceitas pela operadora.

## Revisão final
<!-- Preencher somente após todas as tarefas completed: data · review-NNN · veredito · relatório. -->
- 2026-11-29 · review-001 · REPROVADO (2 bloqueantes, 3 importantes, 3 menores) · high · 4 lotes · reviews/review-001.md
- 2026-11-29 · review-002 · REPROVADO (1 bloqueante, 2 menores) · medium · 1 lote · reviews/review-002.md
- 2026-11-29 · review-003 · REPROVADO (1 importante: V-11b intermitente no limite de 30 s) · medium · 1 lote · reviews/review-003.md
- 2026-11-29 · review-004 · APROVADO COM RESSALVAS (1 menor: folga do V-11b; S-2 de spec aberta) · low · 0 lotes · reviews/review-004.md

## Restrições globais
- Aplicar AGENTS.md/RTK e .agents/rules/code-standards.md; skills obrigatórias por camada estão em cada arquivo de tarefa. Manter cópias de rules .agents/.claude iguais se houver alteração, sem alterá-las por esta feature.
- Arquivos .ts/classes até 100 linhas; funções até 30; até três parâmetros ou objeto; sem comentários dispensáveis/segredos e sem mais de três if/else encadeados.
- Não implementar publicação, critérios/revisão da rota direta, QA na lista Em andamento, imagens na aba Artefatos, limite de rodadas, correções pela sessão QA, nova Revisão após QA, ou ações legadas qa_* (§4/§9).
- Não alterar qa-report ou qa-execution; injetá-las intactas. Prompts de §7.5 são literais e o mapeamento de Verdict pertence à sessão. Não fazer commit, push ou PR.
- Mesma máquina de estados e exclusão global entre review/qa. QA usa reviewing com papel qa_plan/qa e partial=false, documento na pasta do ciclo.
- Relatórios capturados até 1 MB; imagens PNG/JPEG/GIF/WebP por assinatura, até 5.242.880 bytes e 40 por rodada, deduplicadas e guardadas com motivo quando indisponíveis.
- WorkAuthorization no servidor: start/request exigem posse, get/content/plan e imagens exigem leitura. Sem sessão na imagem: 401; sem acesso autenticado: 404.
- O polling de 3 s transporta só estado/metadados; conteúdo sob demanda e cache por versão; src só para imagens da própria rodada.
- Testes conforme software-testing: cenário → oráculo da spec → fronteira real, com testes junto do comportamento. Integração API exige --config vitest.integration.config.ts; não usar TEST_DATABASE_URL local.
- Verificação proporcional: afetados durante implementação; typecheck agrupado; suítes completas por pacote uma vez ao final da tarefa. Build por rota/configuração/fluxo pertinente. Primeiro Playwright e após migration exigem e2e:prepare; sem skip/fixme, timeout maior ou menos workers.
- Gate consolidado §24 em 07.2: API test + test:integration, web test, pnpm typecheck, pnpm lint, pnpm build e apenas specs E2E afetados. A validação destes documentos não é prova de funcionamento da feature.

## Premissas e bloqueios
- A spec declara nenhuma pendência de produto. Seu cabeçalho ainda diz Em revisão; os arquivos são proposta pending e não autorizam implementação.
- Os arquivos foram gerados diretamente porque o pedido explícito foi salvar as tarefas e parar para revisão; a aprovação acontece sobre estes documentos. Não foi inserida uma aprovação intermediária.
- **P-06 / coordenação de migration:** checkout atualmente registra até 0058; 0059/0060 reservadas para #20/#22, e QA fica 0061. A 01.1 deve conferir a ordem real antes de executar. Não há dependência funcional dessas issues.
- **Caminhos com ".." (decidido em 2026-11-29):** a citação é resolvida relativa ao relatório; ".." é aceito se o resultado ficar dentro do checkout e recusado como `outside` se sair (por ".." ou link simbólico). A spec foi ajustada (§7.6, NFR-01).
- **Arquivo ilegível (decidido em 2026-11-29):** o `unreadable` do leitor vira `not_found`; `QaImageFailure` mantém os cinco motivos (spec §7.6).
- **Rota de imagem (decidido em 2026-11-29):** 401 sem sessão, 404 sem acesso ou id inexistente; REQ-046 foi reescrito para bater com §15.
- **P-07:** a rota direta atual não oferece Revisão; não trazê-la por esta feature. Após #22, QA deve aparecer pela mesma condição dos dados.
- API usa AgentChoice no catálogo real; QaChoice/SessionChoice da spec são aliases conceituais, sem catálogo adicional. Não há .compozy/config.toml; tipos padrão da skill.
- Os comportamentos preservados de §9 recebem IDs locais NC-01–NC-07 para cobertura; migração recebe MIG-01 e gate final DOD-01, sem criar requisitos de produto.
- NC-07 (legados intactos) é coberto junto de DEC-07 na 01; NC-05 (captura só Markdown em outras finalidades) é dono da 07 e tem prova de ingestão V-13h na 02, sem duplicar o teste.
- Não há tarefa manual, smoke com conta real ou teste opt-in. §22 deixa sem prova automática a obediência das skills reais em Claude/Codex, a subida do app do projeto e o custo de uma rodada. O runtime roteirizado prova integração, sem alegar esses resultados.

## Matriz de cobertura
Cada ID funcional tem um dono abaixo. Cada linha V-xx foi expandida em casos concretos exclusivos; referências cruzadas nas mini-tarefas não transferem a propriedade. As fronteiras e resultados completos estão em Testes atribuídos de cada tarefa.

| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| DEC-01 | DEVE reutilizar ciclos/rodadas existentes; o índice de ciclo ativo continua global por trabalho. | 01 · 01.1 |
| DEC-07 | NÃO DEVE reutilizar nem alterar task_execution_* ou qa_result. | 01 · 01.1 |
| B-14 | DEVE parar sessões e ciclo antes de excluir o trabalho, apagando também as imagens. | 01 · 01.4 |
| NC-01 | DEVE preservar estados, prompts, textos e escolhas lembradas da Revisão (§9). | 01 · 01.3 |
| NC-03 | DEVE manter a lista Em andamento baseada apenas em ciclos review (§9). | 01 · 01.3 |
| MIG-01 | DEVE entregar migration 0061 e rollback, journal e FEATURE_MIGRATIONS, conforme §14 e §20. | 01 · 01.1 |
| REQ-041 | As sessões DEVEM receber qa-report e qa-execution com prefixo flow-dev mesmo sem skills no checkout. | 02 · 02.5 |
| B-01 | Relatório repetido DEVE ser recusado com o motivo exato de §7.4. | 02 · 02.2 |
| DEC-03 | Planejamento e teste DEVEM ser turnos distintos na mesma sessão. | 02 · 02.4 |
| DEC-04 | O documento DEVE ser {pasta}/qa/etapa.md. | 02 · 02.2 |
| DEC-08 | A sessão DEVE mapear o Verdict; o Flow Dev NÃO DEVE analisar o texto do relatório para decidir o veredito. | 02 · 02.4 |
| REQ-040 | Ao registrar relatório, DEVE guardar imagens citadas ou o motivo segundo §7.6. | 03 · 03.3 |
| NFR-01 | DEVE conter leitura no checkout por realpath; o serviço de leitura autorizada será conectado na tarefa 05. | 03 · 03.2 |
| NFR-04 | DEVE limitar a 40 imagens de até 5.242.880 bytes por rodada. | 03 · 03.3 |
| B-03 | 45 imagens DEVEM produzir 40 conteúdos e 5 falhas limit. | 03 · 03.1 |
| B-04 | Travessia para fora e symlink externo NÃO DEVEM ser lidos. | 03 · 03.2 |
| B-05 | Texto com extensão .png DEVE falhar como not_image. | 03 · 03.3 |
| B-06 | Citação repetida DEVE gerar uma linha e poder aparecer em dois pontos do relatório. | 03 · 03.1 |
| DEC-02 | Capturas DEVEM ser copiadas para o banco ao fim da rodada. | 03 · 03.3 |
| US-01 | DEVE atender os quatro cenários de início, padrões e recusa cruzada. | 04 · 04.1 |
| US-02 | DEVE atender os quatro cenários de planejamento, reprovação, aprovação e app indisponível. | 04 · 04.5 |
| US-04 | DEVE atender ressalvas, aceitação, correção, falhas e parada; a apresentação fica na tarefa 06. | 04 · 04.6 |
| REQ-002 | DEVE usar escolhas do último QA ou padrões de sessões. | 04 · 04.1 |
| REQ-003 | DEVE iniciar reviewing/qa_plan, rodada 1, partial=false e pasta da revisão aprovada. | 04 · 04.1 |
| REQ-004 | DEVE exigir o último review por started_at em approved/accepted. | 04 · 04.1 |
| REQ-005 | DEVE recusar qualquer segundo ciclo não final, nomeando o tipo ativo. | 04 · 04.3 |
| REQ-006 | DEVE pedir confirmação de sessões abertas com contagem. | 04 · 04.2 |
| REQ-007 | DEVE devolver o mesmo ciclo para o mesmo requestKey. | 04 · 04.3 |
| REQ-008 | DEVE exigir posse para start/request. | 04 · 04.2 |
| REQ-010 | plano válido DEVE mandar teste à mesma sessão, sem mudar rodada. | 04 · 04.4 |
| REQ-011 | execute DEVE registrar rejeição, relatório e capturas antes de passar à Execução. | 04 · 04.5 |
| REQ-012 | aprovada DEVE registrar rodada e encerrar sessões. | 04 · 04.4 |
| REQ-013 | ressalvas DEVE registrar rodada e manter sessões abertas. | 04 · 04.6 |
| REQ-014 | qa da Execução DEVE incrementar rodada e mandar reteste. | 04 · 04.5 |
| REQ-015 | bloqueada DEVE parar por falha com motivo/fallback. | 04 · 04.7 |
| REQ-016 | Documento inválido DEVE falhar com o texto de §7.4. | 04 · 04.7 |
| REQ-017 | Pergunta ou permissão pendente DEVE impedir leitura e avanço. | 04 · 04.7 |
| REQ-018 | DEVE continuar no máximo uma sessão por papel, salvo substituição, sem limite de rodadas. | 04 · 04.5 |
| REQ-019 | Interrupção/encerramento antecipado DEVE falhar. | 04 · 04.7 |
| REQ-020 | Perda de posse ou planejamento não aprovado DEVE parar e encerrar sessões. | 04 · 04.7 |
| REQ-021 | Parar confirmado DEVE encerrar sessões e conservar mudanças do checkout. | 04 · 04.6 |
| REQ-022 | retry DEVE repetir a etapa na sessão disponível ou substituta sem mudar rodada. | 04 · 04.6 |
| REQ-023 | stop em failed DEVE encerrar o QA. | 04 · 04.6 |
| REQ-024 | accept DEVE aceitar ressalvas e encerrar sessões. | 04 · 04.6 |
| REQ-025 | fix em caveats DEVE executar na mesma rodada com prompt de ressalvas. | 04 · 04.6 |
| REQ-026 | Versão obsoleta DEVE recusar com qa_cycle_changed. | 04 · 04.6 |
| NFR-06 | DEVE registrar kind em todos os logs e evento qa_images_captured com contagens sem conteúdo sensível. | 04 · 04.7 |
| B-11 | Duas ações concorrentes DEVEM aceitar a primeira e recusar a segunda. | 04 · 04.6 |
| B-12 | Ambiente de browser indisponível DEVE resultar em bloqueada ou falha por documento ausente. | 04 · 04.7 |
| B-13 | Revisão posterior DEVE fechar o gate e conservar QA anterior visível. | 04 · 04.1 |
| REQ-037 | As capturas DEVEM continuar acessíveis depois da remoção do worktree. | 05 · 05.4 |
| REQ-045 | Membros com leitura DEVEM acessar etapa, plano, relatórios e imagens; controles continuam exclusivos da operadora. | 05 · 05.2 |
| REQ-046 | DEVE responder 401 sem sessão e 404 para imagem inexistente ou inacessível, conforme contrato específico §15/V-08. | 05 · 05.3 |
| NC-04 | QA NÃO DEVE mudar o gate de publicação (§9). | 05 · 05.4 |
| US-03 | DEVE atender os quatro cenários de relatório completo, fluxograma, imagem grande e permanência após remover worktree. | 06 · 06.6 |
| REQ-001 | DEVE inserir QA após Revisão quando houver review aprovado/accepted ou qualquer QA anterior, em qualquer rota já elegível. | 06 · 06.7 |
| REQ-030 | DEVE listar rodadas com número, veredito e data. | 06 · 06.6 |
| REQ-031 | DEVE abrir por padrão o relatório mais recente disponível e mostrar conteúdo completo com imagens no lugar citado. | 06 · 06.6 |
| REQ-032 | Imagem não guardada DEVE mostrar alt e motivo exato, externos somente alt. | 06 · 06.1 |
| REQ-033 | DEVE mostrar documentos inteiros agrupados em Jornadas/Roteiros/Cenários/Outros, e aviso exato se vazio. | 06 · 06.6 |
| REQ-034 | DEVE desenhar Mermaid e mostrar código se falhar. | 06 · 06.2 |
| REQ-035 | DEVE reler estado a cada 3 s até final, exibindo novas rodadas automaticamente. | 06 · 06.3 |
| REQ-036 | DEVE permitir abrir conversas de QA e Execução com as permissões existentes. | 06 · 06.5 |
| NFR-02 | DEVE escapar HTML, restringir links e só criar src de imagens da própria rodada; Mermaid strict e htmlLabels=false. | 06 · 06.1 |
| NFR-03 | Polling NÃO DEVE transferir conteúdo; cache por versão e imagens lazy com cache privado. | 06 · 06.3 |
| NFR-05 | DEVE manter alt ou Captura {k} da rodada {n}, rótulo de fluxograma e código para leitores de tela. | 06 · 06.2 |
| B-02 | Relatório sem capturas DEVE aparecer inteiro sem avisos. | 06 · 06.1 |
| B-07 | Plano não editado no ciclo DEVE mostrar texto exato de plano vazio. | 06 · 06.6 |
| B-08 | Relatório grande DEVE mostrar aviso e caminho, sem ocultar a rodada. | 06 · 06.6 |
| B-09 | Mermaid inválido DEVE mostrar código, preservando o restante do documento. | 06 · 06.2 |
| B-10 | Mermaid com links/scripts NÃO DEVE permitir execução nem links ativos. | 06 · 06.2 |
| DEC-05 | DEVE usar variante própria de Markdown para QA. | 06 · 06.1 |
| DEC-06 | DEVE carregar Mermaid dinamicamente apenas na aba QA. | 06 · 06.2 |
| NC-02 | Artefatos DEVE continuar mostrando imagens como alt (§9). | 06 · 06.1 |
| NC-06 | Rota sem revisão aprovada e sem QA anterior NÃO DEVE ganhar a aba (§9). | 06 · 06.7 |
| DOD-01 | DEVE cumprir §24: suítes API/web, integração real, typecheck, lint, build e E2E afetado. | 07 · 07.2 |
| NC-05 | Captura de outras finalidades DEVE continuar restrita a Markdown (§9); a capacidade binária é exclusiva do runtime roteirizado quando o roteiro a pede. | 07 · 07.2 |
| NC-07 | Legados intactos (mesmo dono de DEC-07) | 01 · 01.1 |
| V-13a | Banco com ciclos e sessões de Revisão anteriores → após migrar, todos os ciclos têm kind=review e preservam estado, rodadas, relatórios e vínculos · Postgres real. | 01 · 01.1 |
| V-13b | Insert de tipos/papéis/finalidades inválidos → constraints recusam; review e qa válidos são aceitos · Postgres real. | 01 · 01.1 |
| V-13c | Banco com ciclos review e qa, sessões e capturas → rollback remove somente dados/estrutura de QA, restaura checks e preserva Revisão · Postgres real. | 01 · 01.2 |
| V-13d | Imagem com conteúdo/failure incoerentes, tamanho diferente de octet_length, >5.242.880 bytes ou source_path repetido na rodada → escrita recusada; mesma origem em outra rodada é aceita · Postgres real. | 01 · 01.2 |
| V-13e | Migração e rollback com registros legados task_execution_* e qa_result preenchidos → valores e estrutura legados preservados · Postgres real. | 01 · 01.2 |
| V-12a | QA mais recente que uma Revisão → tasks.review.get e padrões da Revisão continuam retornando apenas review; id de QA não vaza pela view de Revisão · controller e Postgres reais. | 01 · 01.3 |
| V-12b | QA em execução ou concluído → workActivityReads e reviewProgressReads preservam estágio e última atividade derivados da Revisão · consultas e Postgres reais. | 01 · 01.3 |
| V-12c | Revisão ativa e tentativa de inserir QA, e ordem inversa → índice único recusa o segundo ciclo; ciclos finais permitem um novo · Postgres real. | 01 · 01.3 |
| V-12d | Perfil/leituras alterados → suíte existente da Revisão passa sem mudar os oráculos de estados, textos e prompts · testes existentes com Postgres real, além dos unitários. | 01 · 01.3 |
| V-13f | Trabalho com QA não final, rodadas, imagens e sessões → exclusão para o ciclo e as sessões antes do purge e não deixa imagens órfãs; imagens de outro trabalho permanecem · serviço de exclusão e Postgres reais. | 01 · 01.4 |
| V-02a | kind=review selecionado após extração → mesmos valores, documento reviews/etapa.md, prompts, ações e transições existentes · perfil e regras reais, expectativas anteriores preservadas. | 02 · 02.1 |
| V-01a | Turnos QA planejamento, QA teste e Execução recebem os seis valores de §7.3 → aceita somente plano no planejamento, execute/aprovada/ressalvas no teste, qa na execução e bloqueada nos turnos de QA · perfil/leitor reais. | 02 · 02.2 |
| V-01b | Documento gravado antes de step_started_at ou por outra sessão → inválido, mesmo com valor permitido; evento da sessão da vez após o início é aceito · leitor real com eventos explícitos. | 02 · 02.2 |
| V-01c | Teste conclui com relatório sem edição da sessão na mesma vez, sem .md ou fora de docs/qa/reports/ → inválido · validação real com datas controladas. | 02 · 02.2 |
| V-01d | Relatório com caminho absoluto, travessia ou já usado em qualquer rodada anterior do ciclo → inválido; repetido dá O relatório indicado em {documento} não é novo. · validação real. | 02 · 02.2 |
| V-01e | bloqueada com motivo e sem motivo → preserva a frase ou usa motivo não informado · perfil real. | 02 · 02.2 |
| V-01f | Documento contém chaves adicionais → ignora extras e mantém etapa/relatorio/motivo válidos · leitor real. | 02 · 02.2 |
| V-02b | Testando recebe plano → permanece reviewing, round=1 e muda qa_plan para qa; execute/aprovada/ressalvas/bloqueada produzem os estados de §7.1 · regras reais. | 02 · 02.3 |
| V-02c | Estados QA recebem stop/retry/accept/fix → somente ações de §7.1 são aceitas; finais não admitem continuação, e aceitação/parada encerram · regras reais parametrizadas pelas transições permitidas. | 02 · 02.3 |
| V-02d | retry em failed → mantém rodada e papel; fix em caveats → executa na mesma rodada; qa da Execução na rodada 9 → Testando na rodada 10 · regras reais. | 02 · 02.3 |
| V-02e | Falha de documento em failed seguida de etapa válida → permite a transição prevista; ressalvas não são estado final e conservam sessões · regras reais. | 02 · 02.3 |
| V-03a | Início de QA → mensagem exata de planejamento §7.5, começa por /flow-dev:qa-report docs/qa e inclui bloqueio · builder real. | 02 · 02.4 |
| V-03b | plano concluído → mensagem exata de teste começa por /flow-dev:qa-execution docs/qa e contém regras-do-teste e bloqueio · builder real. | 02 · 02.4 |
| V-03c | Rodada >=2 → reteste exato com relatório anterior, jornadas tocadas e uma vizinha; regras-do-teste e bloqueio presentes · builder real. | 02 · 02.4 |
| V-03d | Primeira Execução → prompt inicial exato: regressão por correção, suíte, proibição de alterar docs/qa/ e de commit/push/PR · builder real. | 02 · 02.4 |
| V-03e | Nova reprovação com sessão de Execução existente → continuação exata de §7.5 · builder real. | 02 · 02.4 |
| V-03f | Pedir correção de ressalvas com ou sem sessão de Execução → prompt exato de ressalvas · builder real. | 02 · 02.4 |
| V-03g | QA substituta antes de plano, depois de plano na rodada 1 e em reteste; Execução substituta → planejamento, teste, reteste e inicial do papel respectivamente · seleção real. | 02 · 02.4 |
| V-03h | Caminhos inválidos em documento/relatório/pasta → builder recusa; caminho válido deriva docs/qa/reports/{data}-{último segmento}-rodada-{n}.md com relógio controlado · validação real. | 02 · 02.4 |
| V-13g | Projeto sem skills próprias, contexto gerado para Claude e Codex → cópias qa-report e qa-execution disponíveis sob flow-dev, mantendo disable-model-invocation:true · builder real e filesystem temporário. | 02 · 02.5 |
| V-13h | Eventos qa e qa_execute capturam artefatos → QA guarda Markdown do plano/relatórios e Execução acompanha pasta do conjunto como review_execute; outras finalidades continuam somente Markdown · ingestão real, captura binária exclusiva do fechamento da rodada. | 02 · 02.5 |
| V-07a | Relatório docs/qa/reports/x.md cita ../evidence/x.png → sourcePath docs/qa/evidence/x.png; duas citações equivalentes geram uma entrada na ordem da primeira · extrator real. | 03 · 03.1 |
| V-07b | Citações http(s) → não geram download nem linha de captura; destino absoluto/que escapa ao checkout → outside · resolução real. | 03 · 03.1 |
| V-07c | 45 caminhos únicos e citações repetidas intercaladas → primeiros 40 elegíveis à leitura e cinco limit; duplicatas não consomem nova posição · extrator/captura reais. | 03 · 03.1 |
| V-07d | Arquivo dentro do checkout versus caminho que sai e symlink externo → somente arquivo contido é lido; externos retornam outside sem bytes · filesystem temporário real. | 03 · 03.2 |
| V-07e | Imagem com exatamente 5.242.880 bytes versus 5.242.881 → primeira aceita, segunda too_large, sem carregar arquivo excessivo inteiro · filesystem real. | 03 · 03.2 |
| V-07f | Arquivo ausente → not_found; erro de leitura não derruba captura, é traduzido explicitamente conforme premissa registrada · filesystem real. | 03 · 03.2 |
| V-07g | PNG/JPEG/GIF/WebP válidos com extensão qualquer → tipo da assinatura, bytes, tamanho e sha256 persistidos; texto .png e assinatura não suportada → not_image · leitor/captura e Postgres reais. | 03 · 03.3 |
| V-07h | Arquivos ausentes, externos, grandes e excedentes → linha de falha correspondente com conteúdo nulo; duplicata conserva uma única linha por rodada · captura e Postgres reais. | 03 · 03.3 |
| V-07i | PNG citado em rodadas distintas → uma cópia por rodada com origem deduplicada somente na própria rodada · Postgres real. | 03 · 03.3 |
| V-07j | Todas as citações falham por motivos de imagem → captura retorna mapa de falhas completo e permite registrar a rodada · captura/DAO e Postgres reais. | 03 · 03.4 |
| V-07k | Erro de persistência provoca rollback da transação de rodada/imagens → nenhum registro parcial fica visível; retry não duplica origens · Postgres real, falha controlada de escrita. | 03 · 03.4 |
| V-04a | Última Revisão approved ou accepted e nenhum ativo → get abre gate e start cria QA round=1, qa_plan, partial=false, pasta correta · controller/serviço e Postgres reais. | 04 · 04.1 |
| V-04b | Sem Revisão ou última Revisão rejected/failed/stopped/em andamento, inclusive revisão nova após QA aprovado → início recusado com código de §15; QA antigo continua retornado em get · controller e Postgres reais. | 04 · 04.1 |
| V-04c | Sem QA prévio → padrões de sessões; com QA prévio → qa/executor do último QA por started_at, sem confundir com review · consultas reais. | 04 · 04.1 |
| V-04d | Há k sessões abertas → qa_sessions_open com contagem, sem criar ciclo; confirmação permite iniciar · controller e Postgres reais. | 04 · 04.2 |
| V-04e | Não operadora chama start ou request → FORBIDDEN; membro leitor chama get → dados sem operação autorizada · WorkAuthorization real e Postgres real. | 04 · 04.2 |
| V-04f | Escolha inválida, serviço ausente, checkout/skill indisponível → pré-condições de sessão existentes recusam sem criar ciclo · guard real e portas externas controladas. | 04 · 04.1 |
| V-04g | Repetição da mesma chave pelo mesmo ator, inclusive após resposta perdida → mesmo cycleId e nenhum ciclo/sessão duplicado · Postgres real. | 04 · 04.3 |
| V-04h | Dois starts de QA simultâneos com chaves distintas → somente um ciclo; perdedor recebe qa_cycle_active · transações concorrentes reais. | 04 · 04.3 |
| V-04i | QA ativo ao iniciar Revisão → qa_cycle_active; Revisão ativa ao iniciar QA → review_cycle_active; corrida entre os tipos mantém um único ciclo e erro nomeia o vencedor · serviços e Postgres reais. | 04 · 04.3 |
| V-05a | QA novo termina planejamento válido → recebe teste na mesma sessão, round=1, step_started_at renovado e sem aceitar documento antigo · motor/entrega/DAOs e Postgres reais, runtime roteirizado. | 04 · 04.4 |
| V-05b | Teste aprovado na rodada 1 com relatório e captura → registra versão/imagem atomicamente, aprova e encerra QA sem abrir Execução · motor e Postgres reais. | 04 · 04.4 |
| V-05c | Vários ticks repetem o mesmo fim de turno → uma transição, uma rodada e uma mensagem; relatório grande ainda registra rodada/version indisponível · worker e Postgres reais. | 04 · 04.4 |
| V-05d | Plano → not ready com capturas → Execução → qa → ready → duas rodadas, apenas duas sessões continuadas, relatório novo em cada rodada e encerramento final · motor/entrega/retomada, runtime roteirizado e Postgres reais. | 04 · 04.5 |
| V-05e | Reinício do serviço entre abertura e vínculo, e entre mensagem e avanço → retoma sem sessão, rodada, captura ou entrega duplicada; turno da sessão que não é da vez é ignorado · recuperação real com interrupções controladas. | 04 · 04.5 |
| V-07l | Rodada real com todas as capturas inválidas → veredito é registrado e ciclo transita normalmente com motivos persistidos · motor e Postgres reais. | 04 · 04.5 |
| V-05f | Ressalvas → fix → Execução → qa → rodada 2 → aprovação, reutilizando sessões; fix sem Execução anterior abre com prompt de ressalvas · motor e Postgres reais. | 04 · 04.6 |
| V-06a | accept em caveats → accepted e sessões encerradas; stop em reviewing/executing/failed → stopped e sessões encerradas, sem desfazer checkout · worker e Postgres reais. | 04 · 04.6 |
| V-06b | retry em failed → mesma rodada e mensagem; sessão encerrada é substituída com prompt do estágio correto, sem repetir planejamento já concluído · retomada real. | 04 · 04.6 |
| V-06c | Duas abas enviam stop com mesma revision → primeira ação efetiva, segunda qa_cycle_changed; ação inválida e ciclo de outro trabalho não alteram estado · controller e Postgres reais. | 04 · 04.6 |
| V-06d | QA grava bloqueada com motivo/sem motivo em planejamento ou teste → failed com O QA não conseguiu testar: {motivo}, preservando rodada · motor e Postgres reais. | 04 · 04.7 |
| V-06e | Turno sem documento novo/válido ou relatório repetido → failed com motivo específico de §7.4; documento válido posterior destrava pelo mesmo motor · captura/leitor e Postgres reais. | 04 · 04.7 |
| V-06f | Pergunta ou permissão pendente em sessão do ciclo → nenhum documento lido nem avanço até resolver; depois segue normalmente · fluxo de interação e Postgres reais. | 04 · 04.7 |
| V-06g | Sessão da vez interrompida/encerrada/launch_failed → failed com motivo exato, sem passagem para outro papel · motor real. | 04 · 04.7 |
| V-06h | Perda de posse ou planejamento refeito/não aprovado → stopped, motivo exato e pedido de encerramento de ambas as sessões · guard/worker e Postgres reais. | 04 · 04.7 |
| V-06i | Transições e captura com sucesso/falhas → logs contêm cycleId, kind, round e contagens por motivo, evento qa_images_captured; não incluem bytes, relatório ou prompt · logger de teste, motor/captura reais. | 04 · 04.7 |
| V-09a | Duas rodadas com versões distintas do mesmo artefato e captura → content retorna a versão vinculada à rodada solicitada e só seu mapa; ids de outro ciclo/trabalho não atravessam autorização · controller/DAO e Postgres reais. | 05 · 05.1 |
| V-09b | Relatório >1 MB ou versão ausente → too_large ou missing com path, preservando a rodada; não lê filesystem nem inventa Markdown · Postgres real. | 05 · 05.1 |
| V-09c | QA grava/regrava jornadas, charters, scenarios e outros Markdown do plano → plan retorna cada documento na última versão, agrupado corretamente; docs de outro ciclo/sessão, relatórios e etapa.md não entram · eventos/artefatos e Postgres reais. | 05 · 05.2 |
| V-09d | QA reaproveita plano sem editar documentos no ciclo → documents vazio; membro leitor obtém plano/relatório, não membro recebe recusa de leitura · WorkAuthorization e Postgres reais. | 05 · 05.2 |
| V-08a | GET sem sessão → 401 sem bytes, inclusive para id conhecido · rota real e resolvedor de sessão controlado. | 05 · 05.3 |
| V-08b | Ator autenticado sem acesso ao projeto e id inexistente → mesmo 404 sem bytes; linha de imagem com failure não é servida · rota/controller e Postgres reais. | 05 · 05.3 |
| V-08c | Membro com leitura → 200 com bytes e tipo corretos; nosniff, CSP default-src none com sandbox e Cache-Control private,max-age=31536000,immutable · rota e autorização reais. | 05 · 05.3 |
| V-08d | Captura persistida e checkout removido → membro ainda recebe mesmos bytes pela rota e Markdown pela versão guardada · FS temporário removido, rota e Postgres reais. | 05 · 05.4 |
| V-10a | get de QA com plano/relatório/imagens grandes → DTO só contém estado/metadados, sem markdown ou bytes; content/plan são chamadas independentes · procedures e Postgres reais. | 05 · 05.4 |
| V-04j | Estado de QA muda enquanto critérios de publicação permanecem iguais → regras de publicação existentes continuam ignorando kind=qa · integração com gate real se presente; se Issue #20 ausente, provar que leituras review-only permanecem e registrar ausência sem criar gate novo. | 05 · 05.4 |
| V-09e | Relatório cita imagem conhecida na rodada → img no ponto da citação com src /api/qa-images/{id}, alt e loading=lazy; citação repetida usa o mesmo src · renderer real. | 06 · 06.1 |
| V-09f | Imagem sem id com cada failure → alt e motivo exato §7.6; externa → somente alt; alt vazio → Captura {k} da rodada {n} · renderer real. | 06 · 06.1 |
| V-09g | Imagem de outra rodada, HTML <script> e links javascript/data → nenhum src estrangeiro, HTML escapado e links proibidos sem execução; http(s)/mailto/# válidos preservados · renderer real. | 06 · 06.1 |
| V-09h | Relatório sem capturas → Markdown completo sem aviso; renderer Artefatos recebe imagem → continua somente alt · renderers reais. | 06 · 06.1 |
| V-09i | Bloco mermaid em Markdown → marcador e desenho no cliente com strict e htmlLabels=false; import dinâmico somente quando usado · parser/componente reais com biblioteca dublê. | 06 · 06.2 |
| V-09j | Erro de sintaxe/desenho → código disponível e restante do documento preservado; nome do documento → Fluxograma de {nome} e código acessível a leitor de tela · componente real. | 06 · 06.2 |
| V-09k | Fluxograma contém link/script → SVG sanitizado sem scripts nem links ativos, sem handlers e sem HTML labels · componente/sanitização reais com saída hostil do dublê; desenho real será provado no E2E. | 06 · 06.2 |
| V-10b | Ciclo não final → get a cada 3 s, cancelado ao desmontar/trocar trabalho e em estado final; pendências/caveats/failed continuam observados · hook real, temporizador falso e API falsa. | 06 · 06.3 |
| V-10c | Abrir relatório/plano e repetir polls sem mudança de versão → uma busca de conteúdo por versão, sem rebaixar conteúdo ou buscar todas as rodadas; nova versão ou ciclo invalida só conteúdo pertinente e ignora resposta obsoleta · hook real. | 06 · 06.3 |
| V-10d | Nova rodada com relatório chega por polling → seleção padrão acompanha a mais recente com relatório sem reload, preserva leitura explícita de rodada anterior e não mistura imagens · hook real. | 06 · 06.3 |
| V-10e | Sem ciclo ou último final → escolhas vindas do backend editáveis e Iniciar QA conforme gate; ciclo ativo → escolhas fixas; bloqueios mostram textos exatos §7.4 · componentes reais. | 06 · 06.4 |
| V-10f | Cada estado de §7.1 e pendências → botões corretos, status/copy exatos, confirmações de sessões abertas e parada; conflito qa_cycle_changed mostra estado atualizado · componentes reais e API falsa. | 06 · 06.5 |
| V-10g | Membro leitor → nenhum controle de mutação, mensagem O QA ainda não começou. quando vazio, Aguardando a pessoa operadora quando pertinente; conversas respeitam permissões e só existem se sessão criada · componentes reais. | 06 · 06.5 |
| V-09l | Documentos de todos os quatro grupos → texto integral em Jornadas/Roteiros/Cenários/Outros, sem resumo ou truncamento, com renderer QA · componentes reais. | 06 · 06.6 |
| V-09m | documents=[] ou report.unavailable=too_large → textos exatos de plano vazio/relatório grande com path; missing exibe indisponibilidade sem quebrar a etapa · componentes reais. | 06 · 06.6 |
| V-10h | Rodadas com número, veredito e data → mais recente primeiro, seleção abre conteúdo correspondente e imagens ficam no ponto citado; rodada sem relatório não vira seleção padrão · componentes reais. | 06 · 06.6 |
| V-10i | Há qualquer review approved/accepted ou QA anterior → QA após Revisão; nova Revisão fecha início mas conserva aba/QA anterior; QA ativo é aba inicial · integração real de abas. | 06 · 06.7 |
| V-10j | Sem review aprovado e sem QA → aba ausente, inclusive rota direta atual; se #22 já integrada, direta com review aprovado recebe QA sem implementar regras da #22 · componentes reais. | 06 · 06.7 |
| V-10k | Estados/pedidos pendentes de QA → rótulos de aba Pendente/Em andamento/Aguardando você/Falhou/Concluída conforme §7.2, com variante de membro · modelo e abas reais. | 06 · 06.7 |
| V-11a | write_file textual antigo e novo passo binário explícito → preserva texto/evento file_edit e grava PNG com bytes exatos; encoding/conteúdo inválido é recusado sem arquivo corrompido · runtime e FS temporário reais. | 07 · 07.1 |
| V-11b | Seed com Revisão aprovada e operadora com acesso ao repositório → pela UI inicia QA, vê plano com fluxograma realmente desenhado, Reprovada com captura carregada no ponto citado, Executando e Aprovado na rodada 2 sem reload · Playwright/app/worker/Postgres reais, runtime e GitHub roteirizados. | 07 · 07.2 |
| V-11c | Sessão aberta em ambiente E2E após ampliar contexto → qa-report/qa-execution estão presentes junto das skills anteriores; fluxo terminal-execution existente permanece verde · contexto/worker reais. | 07 · 07.2 |

## Foco de revisão
1. Vazamento de QA para Revisão/padrões/Em andamento → filtros review-only e exclusão global simultâneos → V-12a–d na 01.3 e V-04i na 04.3.
2. Documento do turno anterior ou da sessão errada → recusa e step_started_at renovado entre plano/teste → V-01b na 02.2 e V-05a na 04.4.
3. Travessia, symlink externo, duplicata e limite → nenhum byte externo, uma linha por origem e falhas registradas sem derrubar rodada → V-07a–l nas 03.1–03.4/04.5.
4. Remoção do checkout ou acesso indevido → conteúdo preservado no banco e autorização real 401/404/200 com cabeçalhos → V-08a–d nas 05.3–05.4.
5. HTML, src de outra rodada ou Mermaid hostil → escape, mapa fechado, modo estrito sem links ativos e fallback acessível → V-09e–k nas 06.1–06.2; desenho/imagem reais no browser em V-11b na 07.2.
