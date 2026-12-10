# Spec: Clareza do relatório de QA e dos bugs

> **Status:** Em revisão · **Data:** 2026-12-09 · **Nível:** L3 spec-first
> **Contexto lido:** Issue #40; `docs/specs/etapa-de-qa/spec.md` (Issue #16); `apps/web/src/features/issues/assigned-work/components/{QaStage,QaReport,QaRoundList,QaPlan,QaMarkdownView}.tsx`; `qaMarkdown.ts`; `hooks/useQaContent.ts`; `packages/api/src/application/services/review/{qaContentService,qaImageCapture,qaImageRefs,qaRoundRecorder}.ts`; `cycleProfiles/qaPrompts.ts`; `infra/database/dao/review/drizzleQaContentDao.ts`; `schema/tasks/qaImages.ts`; skills `qa-execution` (modelo de relatório) e `qa-report` (`bug-registry.md`, modelo de bug); exemplo real `docs/qa/reports/2026-11-30-notificacoes-por-email-rodada-1.md` e `docs/qa/bugs/`.

## Resumo para revisão

- **O que muda:** cada rodada do QA passa a abrir com um resumo: o veredito, os bugs da rodada contados por impacto, um texto curto em português e o que depende da pessoa operadora. O relatório completo fica recolhido em "Ver relatório completo". Uma nova sub-aba **Bugs** lista todos os bugs do ciclo, cada um num cartão com título, impacto, situação e onde acontece. Ao abrir o cartão aparecem o resumo, os passos, o esperado e o obtido, além das capturas em miniatura, que ampliam com um clique.
- **Por quê:** hoje a rodada mostra o caminho do arquivo como título e o relatório inteiro da skill (≈24 KB, títulos em inglês, matriz e relatos por sessão). Os bugs aparecem só como IDs (`BUG-20261130-…`) e as capturas ficam espalhadas pelo texto.
- **Decisões principais:** DEC-01 os bugs de uma rodada são os que o relatório dela cita, lidos das versões capturadas de `docs/qa/bugs/<id>.md`; DEC-02 o pedido à sessão de QA exige as seções "Resumo" e "O que depende de você" e capturas com sintaxe de imagem nos bugs; DEC-03 as capturas dos bugs são copiadas na mesma tabela das do relatório, sem migration; DEC-04 a leitura estruturada é feita no servidor.
- **Riscos principais:** a sessão pode não seguir o formato pedido (mitigação: tudo é opcional e a tela degrada para o que existir); limite de 40 capturas por rodada agora compartilhado (os bugs têm prioridade, DEC-03).
- **Como vamos verificar:** testes unitários de leitura do bug e do resumo; integração com Postgres real para conteúdo, bugs e captura; testes de componente das três sub-abas; um e2e novo com ciclo semeado e o V-11b ajustado.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

A etapa de QA (Issue #16) tem as sub-abas "Plano de QA" e "Rodadas". Em Rodadas, a pessoa operadora escolhe uma rodada e vê o relatório escrito pela sessão de QA, exibido inteiro como Markdown, com o caminho do arquivo como título. O relatório segue o modelo da skill de execução: escopo, personas, fluxos, uma matriz de sessões, relatos por sessão com as capturas no meio, correções, atritos, erros, verificações humanas, decisões, aprendizados e o status final, que fica no fim do texto. Para saber se a rodada passou, o que quebrou e o que fazer, a pessoa precisa ler tudo.

Os bugs ficam num registro próprio, um documento por bug, com título, impacto para quem usa, situação, persona, passo da jornada, passos de reprodução, esperado/obtido e evidências. A tela não mostra esses documentos. O relatório só cita os IDs, e as evidências do bug são caminhos em texto, sem imagem.

## 2. Usuários e papéis

- **Pessoa operadora:** lê a rodada para decidir entre aceitar ressalvas e pedir correção. Precisa saber em segundos o veredito, o que falhou e o que depende dela.
- **Leitor do trabalho** (quem tem acesso de leitura ao repositório): vê as mesmas informações, sem ações. As permissões não mudam.

## 3. Objetivos

- O-1: entender o resultado de uma rodada sem ler o relatório completo.
- O-2: ver em um só lugar quais bugs o ciclo encontrou, quais continuam abertos e o tamanho do impacto de cada um.
- O-3: ver as capturas de cada bug junto dele, em tamanho legível quando necessário.

## 4. Fora de escopo

- Sub-aba "Plano de QA": continua como está (decisão da operadora; vai para Sugestões).
- Editar, reclassificar ou mudar a situação de um bug pela tela: o registro continua sendo escrito pelas sessões.
- Mudar o veredito, as ações do QA ou o ciclo de rodadas da Issue #16.
- Bugs com IDs antigos fora do formato `BUG-AAAAMMDD-slug`: o registro novo não os cunha (`bug-registry.md`).
- Etapa de Revisão: mesma estrutura de rodadas, mas a Issue não pede mudança nela.

## 5. Histórias de usuário

### US-01 — Resumo da rodada (P1)
Como pessoa operadora, quero ver no topo da rodada o veredito, os bugs por impacto, um resumo curto e o que depende de mim, para decidir sem ler o relatório inteiro.
- **Por que P1:** é o centro da queixa sobre o relatório confuso.
- **Teste independente:** uma rodada reprovada com relatório no formato novo mostra o resumo e mantém o relatório recolhido.
- **Cenários de aceite:**
  1. **Dado** a rodada 1 reprovada, cujo relatório tem "Resumo", "O que depende de você" e cita 2 bugs (1 de impacto "Impede concluir" e 1 de "Atrito", ambos abertos), **quando** a pessoa abre Rodadas, **então** vê "Reprovada", "2 bugs nesta rodada · 2 abertos", as contagens "Impede concluir 1 · Atrito 1", o texto das duas seções e o botão recolhido "Ver relatório completo".
  2. **Dado** a mesma rodada, **quando** a pessoa aciona "Ver relatório completo", **então** o relatório inteiro aparece com as imagens, como hoje, e o caminho do arquivo aparece como detalhe discreto.
  3. **Dado** uma rodada anterior a esta mudança, sem as duas seções, **quando** a pessoa a abre, **então** vê o veredito e as contagens, sem as seções ausentes e sem erro.
  4. **Dado** um relatório acima de 1 MB, **quando** a pessoa abre a rodada, **então** vê o veredito e a mensagem atual de relatório grande demais, sem contagens.

### US-02 — Lista de bugs do ciclo (P1)
Como pessoa operadora, quero uma sub-aba Bugs com todos os bugs do ciclo e sua situação atual, para saber o que ainda está aberto.
- **Por que P1:** é a "etapa de bugs" pedida na Issue.
- **Teste independente:** num ciclo com duas rodadas, a sub-aba lista cada bug uma vez, com a situação mais recente.
- **Cenários de aceite:**
  1. **Dado** um bug citado na rodada 1 como `open` e na rodada 2 como `verified`, **quando** a pessoa abre Bugs, **então** vê um único cartão com "Verificado", "Achado na rodada 1 · atualizado na rodada 2".
  2. **Dado** 3 bugs (Atrito aberto, Impede concluir aberto, Cosmético verificado), **quando** a pessoa abre Bugs, **então** a ordem é Impede concluir aberto, Atrito aberto, Cosmético verificado.
  3. **Dado** um ciclo com rodadas cujos relatórios não citam bugs, **quando** a pessoa abre Bugs, **então** vê "Nenhum bug encontrado neste ciclo."
  4. **Dado** um bug citado cujo documento não foi capturado, **quando** a pessoa abre Bugs, **então** vê um cartão com o ID e "Detalhes indisponíveis: o documento deste bug não foi capturado."

### US-03 — Detalhes e capturas de um bug (P1)
Como pessoa operadora, quero abrir um bug e ver o que aconteceu, como reproduzir e as capturas, para entender o problema sem procurar no relatório.
- **Por que P1:** a Issue pede que os prints apareçam de forma objetiva.
- **Teste independente:** um bug com 2 capturas mostra 2 miniaturas e amplia uma delas.
- **Cenários de aceite:**
  1. **Dado** um bug com resumo, passos, esperado, obtido e 2 capturas, **quando** a pessoa abre o cartão, **então** vê as quatro partes de texto e 2 miniaturas com legenda.
  2. **Dado** o cartão aberto, **quando** a pessoa aciona a miniatura "Rodapé no celular", **então** um diálogo mostra a captura em tamanho real com a legenda. Esc fecha o diálogo e o foco volta para a miniatura.
  3. **Dado** uma captura que não pôde ser copiada (fora do checkout, não é imagem, grande demais ou acima do limite), **quando** a pessoa abre o cartão, **então** vê a legenda com o motivo, no lugar da miniatura.
  4. **Dado** um bug sem captura citada, **quando** a pessoa abre o cartão, **então** vê "Sem capturas."

## 6. Requisitos funcionais

Resumo da rodada (US-01)
- **REQ-001** (US-01): QUANDO uma rodada com veredito é exibida, o sistema DEVE mostrar, antes de qualquer outro conteúdo da rodada, o veredito, o total de bugs citados e quantos estão abertos, e a contagem por impacto, só dos impactos com pelo menos 1 bug.
- **REQ-002** (US-01): QUANDO o relatório da rodada contém a seção "Resumo" ou a seção "O que depende de você", o sistema DEVE exibir o texto de cada seção presente, com esses títulos, logo abaixo do veredito.
- **REQ-003** (US-01): SE uma das duas seções não existe no relatório, ENTÃO o sistema DEVE omitir só aquela seção, sem mensagem de erro.
- **REQ-004** (US-01): SE a rodada não cita nenhum bug, ENTÃO o sistema DEVE mostrar "Nenhum bug nesta rodada." no lugar das contagens.
- **REQ-005** (US-01): O sistema DEVE mostrar o relatório completo dentro de um bloco recolhido por padrão, com o rótulo "Ver relatório completo", contendo o conteúdo e as imagens exatamente como são exibidos hoje e o caminho do arquivo como detalhe. O caminho deixa de ser o título da rodada.
- **REQ-006** (US-01): SE o relatório está indisponível (ausente ou acima de 1 MB), ENTÃO o sistema DEVE mostrar o veredito e a mensagem atual de indisponibilidade, sem contagens nem bloco recolhido.

Lista de bugs (US-02)
- **REQ-007** (US-02): O sistema DEVE exibir a sub-aba "Bugs" depois de "Plano de QA" e "Rodadas" sempre que o QA tiver um ciclo.
- **REQ-008** (US-02): QUANDO a sub-aba Bugs é aberta, o sistema DEVE listar uma vez cada bug citado por qualquer rodada do ciclo, com a situação e os dados da versão vista pela última rodada que o citou.
- **REQ-009** (US-02): Cada cartão DEVE mostrar o título, o impacto, a situação, a persona e o passo da jornada, quando existirem, e "Achado na rodada N", acrescido de "· atualizado na rodada M" quando M ≠ N.
- **REQ-010** (US-02): O sistema DEVE ordenar os cartões pela situação (Aberto, Corrigido, Verificado, Não será corrigido, Inválido, desconhecida) e, dentro dela, pelo impacto (Impede concluir, Perda de dados, Abala a confiança, Atrito, Cosmético, desconhecido) e pelo ID.
- **REQ-011** (US-02): SE nenhuma rodada do ciclo tem veredito, ENTÃO o sistema DEVE mostrar "Nenhum bug ainda."; SE há rodadas com veredito e nenhum bug citado, ENTÃO DEVE mostrar "Nenhum bug encontrado neste ciclo."
- **REQ-012** (US-02): SE um bug citado não tem documento capturado, ENTÃO o sistema DEVE mostrar o cartão com o ID e "Detalhes indisponíveis: o documento deste bug não foi capturado.", ordenado como situação e impacto desconhecidos.
- **REQ-013** (US-02): ENQUANTO a lista carrega, o sistema DEVE mostrar "Carregando os bugs…"; SE a leitura falhar, ENTÃO DEVE mostrar a mensagem atual de conteúdo indisponível do QA.

Detalhes e capturas (US-03)
- **REQ-014** (US-03): QUANDO a pessoa abre um cartão, o sistema DEVE mostrar, nas partes que existirem no documento, "O que aconteceu", "Como reproduzir" (os passos), "Esperado", "Obtido" e "Capturas".
- **REQ-015** (US-03): O sistema DEVE mostrar cada captura citada no documento do bug como miniatura com legenda (o texto alternativo da imagem; sem texto, "Captura N").
- **REQ-016** (US-03): QUANDO a pessoa aciona uma miniatura, o sistema DEVE abrir um diálogo com a captura em tamanho real e a legenda; QUANDO a pessoa aperta Esc ou aciona "Fechar", o diálogo DEVE fechar e devolver o foco à miniatura.
- **REQ-017** (US-03): SE uma captura não foi copiada, ENTÃO o sistema DEVE mostrar a legenda com o motivo, usando os textos atuais de falha de imagem do QA.
- **REQ-018** (US-03): SE o bug não cita captura, ENTÃO o sistema DEVE mostrar "Sem capturas."

Pedido às sessões (US-01, US-03)
- **REQ-019** (US-01): QUANDO o Flow Dev pede um teste ou reteste à sessão de QA, o pedido DEVE exigir que o relatório comece, logo depois do título, com "## Resumo" (2 a 5 frases em português simples: o que foi testado, o que funcionou e o que falhou) e "## O que depende de você" (verificações e decisões que só a pessoa operadora pode fazer, ou "Nada.").
- **REQ-020** (US-03): O mesmo pedido DEVE exigir que cada documento de bug mantenha os rótulos do modelo de bug e insira cada captura na seção de evidências com a sintaxe de imagem do Markdown, com o caminho relativo ao documento do bug.
- **REQ-021** (US-03): QUANDO uma rodada é registrada, o sistema DEVE copiar também as capturas citadas pelos documentos dos bugs que o relatório cita, com as mesmas regras de validação das capturas do relatório.

## 7. Regras de negócio

- **Bug citado:** qualquer ID no formato `BUG-` + 8 dígitos + `-` + slug minúsculo com hífens que apareça no relatório da rodada. O documento do bug é `docs/qa/bugs/<ID>.md`.
- **Versão de um bug numa rodada:** a última versão do documento capturada até o momento em que a rodada foi registrada.
- **Aberto:** situação `open`. As contagens de "abertos" (REQ-001) usam só essa situação.
- **Rótulos em português:**

| Valor no documento | Rótulo |
|---|---|
| Blocks-Completion / Data-Loss / Trust-Damage / Friction / Cosmetic | Impede concluir / Perda de dados / Abala a confiança / Atrito / Cosmético |
| open / fixed / verified / wont-fix / invalid | Aberto / Corrigido / Verificado / Não será corrigido / Inválido |

  Um valor fora da tabela aparece como está escrito e é ordenado como desconhecido. A comparação ignora maiúsculas e espaços.
- **Limite de capturas:** continua em 40 por rodada e 5 MB por captura (Issue #16), somando relatório e bugs. As capturas dos bugs entram primeiro; uma captura citada nos dois conta uma vez.
- **Permissões:** quem lê a etapa de QA lê o resumo, os bugs e as capturas. Nada novo é editável.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | O relatório cita o mesmo bug várias vezes | Conta e lista uma vez | REQ-001, REQ-008 |
| B-02 | O documento do bug não tem a linha de título "# …" | O título do cartão é o ID | REQ-009 |
| B-03 | O documento não tem impacto ou situação | O cartão omite o campo; ordenado como desconhecido | REQ-009, REQ-010 |
| B-04 | A seção "Resumo" aparece com outro nível de título ("###") ou sem acento ("O que depende de voce") | Reconhecida: só o texto do título conta, sem diferença de maiúsculas e acentos | REQ-002 |
| B-05 | Mais de 40 capturas somando bugs e relatório | As excedentes aparecem com o motivo "limite" | REQ-017, Regras |
| B-06 | Rodada anterior a esta mudança, cujos bugs só citam evidências em texto | O cartão mostra "Sem capturas." | REQ-018 |
| B-07 | O relatório tem uma imagem citada também por um bug | Uma única cópia serve aos dois | Regras |
| B-08 | Rodada em andamento (sem veredito) | Não entra nas contagens nem define "atualizado na rodada" | REQ-008 |

## 9. Comportamento que não muda

- QUANDO a pessoa abre o QA, o sistema DEVE CONTINUAR A abrir na sub-aba atual por padrão (Plano de QA sem rodada pronta; Rodadas com rodada pronta).
- O sistema DEVE CONTINUAR A mostrar a lista de rodadas com número, veredito e horário, e a escolha de rodada.
- O sistema DEVE CONTINUAR A exibir a sub-aba Plano de QA exatamente como hoje.
- O sistema DEVE CONTINUAR A decidir o veredito pelo documento de etapa da sessão, não pelo relatório.
- O sistema DEVE CONTINUAR A servir as capturas só a quem tem acesso ao trabalho (401 sem sessão, 404 sem acesso).
- O sistema DEVE CONTINUAR A exibir as rodadas da Revisão sem mudança.
- O pedido de correção à sessão de Execução DEVE CONTINUAR igual.

## 10. Requisitos não funcionais

- **NFR-01** (acessibilidade): o bloco recolhido e os cartões abrem pelo teclado e informam se estão abertos ou fechados; cada miniatura é um botão com o nome "Ampliar captura: <legenda>"; o diálogo tem título, fecha com Esc e devolve o foco.
- **NFR-02** (desempenho): a sub-aba Bugs carrega com uma leitura por ciclo, sem uma requisição por bug; as miniaturas só carregam quando entram na tela.
- **NFR-03** (segurança): o texto dos bugs e das seções do resumo passa pelo mesmo Markdown seguro do relatório (HTML escapado, imagens só pela rota autorizada).

## 11. Premissas e dependências

- Os documentos de bug gravados pela sessão de QA viram versões capturadas, como todo `.md` tocado com a skill ativa. Edições feitas por shell não são capturadas (limitação conhecida); nesse caso vale REQ-012.
- A skill de execução continua citando os IDs dos bugs no relatório (matriz e relatos), como no modelo atual.
- As sessões seguem o formato pedido na maior parte das vezes; quando não seguem, vale a degradação de REQ-003, B-02 e B-03.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O servidor passa a extrair duas coisas das versões que já guarda. Do relatório da rodada saem as seções do resumo e os IDs de bug citados. Dos documentos `docs/qa/bugs/<ID>.md` sai a estrutura de cada bug. `qa.content` ganha `summary` e `bugs` (resumo curto por bug, para as contagens). O novo `qa.bugs` devolve a lista do ciclo com detalhes e capturas. No registro da rodada, o `QaRoundRecorder` passa a copiar também as capturas citadas pelos bugs, na mesma `task_qa_images`. O prompt de teste/reteste ganha as regras de REQ-019 e REQ-020. Na tela, `QaReport` vira resumo + `<details>`, e a nova sub-aba "Bugs" usa os componentes de cartão e de miniatura com diálogo.

Segue o desenho da Issue #16 (conteúdo lido de versões capturadas, imagens pela rota autorizada) e o padrão de sub-abas da Issue #38 (`StageSubTabsConfig`).

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `qaPrompts.ts` | Regras REQ-019/REQ-020 em `reportRules` | `packages/api/src/application/services/review/cycleProfiles/` | Alterado |
| `qaBugCitations` | IDs citados num Markdown (regex da regra "bug citado") | `services/review/` | Novo |
| `qaBugDocument` | Lê título, impacto, situação, persona, passo, seções e imagens de um documento de bug | `services/review/` | Novo |
| `qaReportSummary` | Extrai "Resumo" e "O que depende de você" | `services/review/` | Novo |
| `qaImageRefs` / `QaImageCapture` | Aceitar vários documentos de origem, com os bugs primeiro e limite total de 40 | `services/review/` | Alterado |
| `QaRoundRecorder` | Buscar as versões dos bugs citados e copiar as capturas deles | `services/review/` | Alterado |
| `QaContentDao` + `DrizzleQaContentDao` | Versões de bugs por caminho até um instante; rodadas com veredito do ciclo | `application/database/dao/`, `infra/database/dao/review/` | Alterado |
| `QaContentService` | `content` com `summary` e `bugs`; novo `bugs(ciclo)` | `services/review/` | Alterado |
| `QaCycleController` + router `qa` + schema | Procedimento `bugs` com a mesma checagem de leitura | `controllers/`, `routers/qa.ts`, `schemas/qa.ts` | Alterado |
| `QaReport` → `QaRoundSummary` + `QaFullReport` | Resumo no topo e relatório recolhido | `apps/web/.../assigned-work/components/` | Alterado/Novo |
| `QaBugList`, `QaBugCard`, `QaCaptureGallery`, `QaCaptureDialog` | Sub-aba Bugs | idem | Novo |
| `useQaContent` + `qaClient` | Buscar `qa.bugs` com chave por ciclo e rodadas com veredito | `assigned-work/hooks/`, `qaClient.ts` | Alterado |
| `QaStage`, `subTabModel`, `stageBarCopy`, `qaCopy`, `qaBugModel` | Terceira sub-aba, textos, rótulos e ordenação | `assigned-work/` | Alterado/Novo |

## 14. Modelo de dados

Nenhuma tabela ou coluna nova; **sem migration**. `task_qa_images` já guarda as capturas por `(round_id, source_path)`, com a unicidade que deduplica B-07. As versões dos bugs já estão em `task_artifact_versions` (caminho em `task_artifacts.relative_path`; `captured_at` é o instante usado na regra "versão de um bug numa rodada", comparado com `task_review_rounds.reviewed_at`). Os dados existentes continuam válidos: as rodadas antigas ganham resumo e bugs na leitura e ficam sem as capturas dos bugs (B-06).

## 15. Interfaces e contratos

```ts
type QaImageView = { sourcePath: string; alt: string; imageId: string | null; failure: QaImageFailure | null };
type QaBugBrief = { id: string; title: string; impact: string | null; status: string | null; available: boolean };

// tasks.qa.content — saída ganha dois campos (entrada igual)
type QaContent = {
  report: { markdown: string } | { unavailable: "too_large" | "missing"; path: string };
  images: QaImageSummary[];
  summary: { overview: string | null; operatorActions: string | null };
  bugs: QaBugBrief[];                    // citados pela rodada, na versão da rodada
};

// tasks.qa.bugs — novo; entrada { projectId, taskId, cycleId }
type QaBug = QaBugBrief & {
  path: string; persona: string | null; journeyStep: string | null;
  foundInRound: number; lastRound: number;
  details: { summary: string | null; reproduction: string | null; expected: string | null; actual: string | null } | null;
  images: QaImageView[];                 // da última rodada que cita o bug
};
type QaBugs = { bugs: QaBug[] };         // ordem de REQ-010 aplicada no servidor
```

Erros: os mesmos de `content`/`plan` (`access_revoked`, `task_unavailable`, ciclo de outro trabalho → `task_unavailable`). Os textos de seção chegam em Markdown cru; a tela os renderiza com o renderer seguro existente, sem imagens (as imagens ficam em `images`).

## 16. Fluxos principais

1. **Registro da rodada:** a sessão de QA termina → `captureStop` grava as versões de relatório e bugs (já existe) → `QaRoundRecorder` lê o relatório, extrai os IDs citados, busca a versão de cada bug até o instante do registro e prepara as capturas (bugs primeiro, depois o relatório, 40 no total) → `recordReview` grava a rodada e as imagens na mesma transação (já existe).
2. **Leitura da rodada:** `qa.content` → checagem de leitura no controller → serviço devolve o relatório, as imagens, o `summary` extraído e os `bugs` da rodada.
3. **Sub-aba Bugs:** `qa.bugs` → checagem de leitura → o DAO busca as rodadas com veredito do ciclo e seus relatórios; o serviço junta os IDs por rodada, busca as versões e as imagens da última rodada de cada bug, lê os documentos e ordena.

## 17. Decisões técnicas

### DEC-01 — Bugs da rodada são os citados pelo relatório
- **Decisão:** a rodada se liga aos bugs pelos IDs que o relatório dela cita, e cada bug usa a última versão capturada até o registro da rodada.
- **Alternativas consideradas:** versões gravadas pela sessão de QA — a mesma sessão atende todas as rodadas do ciclo, então a sessão não separa rodadas; guardar a lista de bugs na rodada — exige migration e muda o registro; ler o campo "Report:" do bug — aponta só para a rodada em que o bug foi achado, não para os retestes.
- **Consequências:** sem migration e funciona para rodadas antigas. Um bug que o relatório não cita não aparece, o que segue o modelo da skill, que cita todo bug registrado ou atualizado.

### DEC-02 — O resumo vem da sessão; as contagens vêm do Flow Dev
- **Decisão:** o prompt exige "## Resumo" e "## O que depende de você" no início do relatório; o Flow Dev calcula o veredito e as contagens. As seções são encontradas pelo texto do título normalizado (B-04).
- **Alternativas consideradas:** ler "Final Status", "Human Verifications Needed" e "Decisions for a Human" do modelo em inglês — títulos variam e não explicam em português simples; só contagens — rejeitada pela operadora.
- **Consequências:** as rodadas antigas não têm texto de resumo (REQ-003).

### DEC-03 — Capturas dos bugs na mesma tabela, com prioridade e limite somado
- **Decisão:** reaproveitar `task_qa_images` por rodada, com `source_path` resolvido em relação ao documento que cita a imagem. A preparação percorre primeiro os bugs (em ordem de ID) e depois o relatório, e para em 40.
- **Alternativas consideradas:** tabela por bug — migration sem ganho, porque a captura já é por rodada; limite separado para os bugs — aumenta o teto de armazenamento definido na #16 sem pedido.
- **Consequências:** um relatório com muitas imagens pode ficar com as últimas marcadas como "limite"; as capturas dos bugs, que são o foco da Issue, ficam garantidas.

### DEC-04 — A leitura estruturada é feita no servidor
- **Decisão:** extração de IDs, seções e campos no `QaContentService` e em funções puras de `services/review/`, consumidas pelo recorder e pela leitura.
- **Alternativas consideradas:** extrair na tela, que já recebe o relatório — duplicaria o extrator de IDs, que o recorder precisa no servidor, e levaria todos os documentos de bug para o cliente.
- **Consequências:** um extrator só, testável com unidades puras; contrato tipado pelo tRPC.

## 18. Segurança, privacidade e permissões

`qa.bugs` passa pela mesma `requireReadTask` de `content`/`plan` (acesso de leitura ao repositório e trabalho no projeto) e filtra o ciclo por `taskId`, `projectId` e `kind = 'qa'`. As imagens continuam pela rota `/api/qa-images/[id]`, que verifica o acesso ao trabalho. A resolução de caminho das capturas dos bugs usa a mesma recusa de caminhos fora do checkout (`outside`). Texto de bug é escapado (NFR-03).

## 19. Observabilidade

O log `qa_images_captured` existente passa a contar também as capturas vindas dos bugs, com o campo novo `bugImageCount`. Não há outro log.

## 20. Migração, rollout e reversão

Sem migration. Basta o deploy: as rodadas registradas antes dele ganham resumo e bugs na leitura, sem capturas nos bugs. Na reversão, as imagens extras gravadas ficam órfãs mas válidas na tabela (a tela antiga só usa as que o relatório cita).

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A sessão ignora o formato das seções ou dos rótulos | Média | Resumo sem texto ou cartão incompleto | Degradação (REQ-003, B-02, B-03); regras explícitas no prompt (REQ-019/020) |
| Bug editado por shell não vira versão | Baixa | Cartão sem detalhes | REQ-012 deixa visível |
| V-11b mais lento ao ganhar passos | Média | Estouro dos 30 s (memória da #16) | V-11b só troca asserções; a nova cobertura vai para um e2e com ciclo semeado |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Base: skill `software-testing`. As ferramentas são as do projeto: Vitest para as funções puras e os componentes (Testing Library, como `QaDocuments.test.tsx` e `QaSubTabs.test.tsx`), a suíte de integração de `packages/api`, com PostgreSQL descartável real (como `qa-content.test.ts` e `qa-image-capture.test.ts`), e Playwright com o ambiente `e2e:prepare`.

- **Real × dublê:** as consultas por instante e a unicidade de `task_qa_images` são risco de SQL, por isso rodam com Postgres real. O leitor de arquivos do checkout usa o leitor binário real sobre um diretório temporário, como hoje. A tela, nos testes de componente, recebe dados prontos do contrato.
- **Controle de variáveis:** `reviewed_at` e `captured_at` vêm fixos dos seeds para provar a regra "até o registro". Os IDs de bug são fixos.
- **Jornadas ponta a ponta:** (1) um e2e novo com um ciclo de duas rodadas semeado no banco (rodadas, versões de relatório e bugs, imagens) prova o resumo, a sub-aba Bugs, os detalhes e o diálogo; (2) o V-11b existente prova que o ciclo real roteirizado continua de ponta a ponta. Ele passa a abrir "Ver relatório completo" para ver o bug e a captura, e o roteiro grava "## Resumo" e um documento de bug.
- **Sem prova automática:** se um modelo real segue as regras novas do prompt (seções do resumo e imagens nos bugs). Vale olhar no teste manual com uma sessão real.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | Regra "bug citado", B-01 | ID com maiúscula ou sem data aceito; repetido contado duas vezes | função pura | IDs da matriz e dos relatos; duplicados; `BUG-001` ignorado |
| V-02 | REQ-002, REQ-003, B-04 | seção com "###" ou sem acento não reconhecida; seção seguinte vazando para dentro | função pura | as duas seções; só uma; nenhuma; título sem acento |
| V-03 | REQ-009, REQ-014, Regras (rótulos), B-02, B-03 | campo errado lido; seção "Evidence" misturada ao texto; título ausente quebra | função pura | modelo completo; sem título; sem impacto; exemplo real de `docs/qa/bugs/` |
| V-04 | REQ-019, REQ-020 | regra ausente do reteste; caminho do relatório trocado | função pura (`qaPrompts.test.ts`) | teste e reteste contêm as duas regras e o caminho |
| V-05 | REQ-021, Regras (limite), B-05, B-07 | capturas dos bugs não copiadas; limite contado por documento; imagem duplicada gravada duas vezes | recorder + Postgres real + leitor de checkout real | bug com 2 capturas; 39 do relatório + 2 de bug; mesma imagem nos dois |
| V-06 | REQ-001, REQ-004, REQ-006, regra "versão de um bug numa rodada" | versão posterior ao registro usada; contagem com bug indisponível; contagem com relatório ausente | serviço + Postgres real | `content` com 2 bugs; versão nova depois do `reviewed_at` ignorada; relatório grande demais |
| V-07 | REQ-008, REQ-010, REQ-012, B-08, US-02 cen. 1–4 | bug repetido entre rodadas; situação da rodada antiga; rodada em andamento definindo `lastRound`; ordem errada | serviço + Postgres real | duas rodadas; ordem situação→impacto→ID; documento ausente; ciclo sem bugs |
| V-08 | Seção 18 | outro trabalho lê os bugs; leitor sem acesso | controller + Postgres real | sem acesso → `access_revoked`; ciclo de outro trabalho → `task_unavailable` |
| V-09 | US-01 cen. 1–4, REQ-001–006 | caminho ainda como título; relatório aberto por padrão; seção ausente vira erro | componente com dados do contrato | resumo completo; abrir "Ver relatório completo"; rodada antiga; indisponível |
| V-10 | US-02, REQ-007, REQ-009, REQ-011, REQ-013 | sub-aba ausente sem rodada; textos de vazio trocados | componente | três sub-abas; "Nenhum bug ainda."; "Nenhum bug encontrado neste ciclo."; carregando e falha |
| V-11 | US-03, REQ-014–018, NFR-01, B-06 | foco perdido ao fechar; falha de captura sem motivo; miniatura sem nome acessível | componente | detalhes; abrir e fechar com Esc; falha "limite"; "Sem capturas." |
| V-12 | Seção 9 | sub-aba padrão mudou; Plano de QA alterado | componente (testes existentes de `QaSubTabs`/`QaDocuments`) | os testes atuais continuam passando sem mudar as asserções do plano |
| V-13 | US-01–03 ponta a ponta | partes não conectadas: contrato, imagem autorizada e diálogo | UI + API + Postgres do e2e; ciclo semeado | resumo da rodada 1; Bugs com "Verificado" e "atualizado na rodada 2"; miniatura amplia e fecha |
| V-14 | Seção 9, REQ-019 no ciclo real | o ciclo roteirizado quebra com o relatório recolhido | UI + API + worker + runtime roteirizado (V-11b) | asserções do relatório passam por "Ver relatório completo"; tempo dentro do padrão |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test` verde.
- `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` seguido do Playwright de `qa-bugs.spec.ts` (V-13) e `qa-cycle.spec.ts` (V-14) verde, sem `test.fixme` e sem aumentar o timeout.
- Nenhum `[PRECISA ESCLARECER]` na spec; a spec é atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma. As decisões de produto foram respondidas pela operadora em 2026-12-09:
- "etapa de bugs" = nova sub-aba Bugs;
- relatório = resumo no topo e o completo recolhido;
- bug = cartão que abre os detalhes;
- capturas citadas no bug e copiadas pelo Flow Dev;
- lista = todos os bugs do ciclo, na situação atual;
- resumo = texto da sessão + contagens do Flow Dev;
- capturas = miniaturas que ampliam;
- Plano de QA fora do escopo.

## Sugestões fora do escopo

- Deixar legível a sub-aba Plano de QA (título pelo "# …" do documento, caminho como detalhe). Ela tem o mesmo problema do caminho como título.
- Botão "Ver bugs" no resumo da rodada, que abre a sub-aba Bugs filtrada pela rodada.
- Número de bugs abertos no rótulo da sub-aba ("Bugs · 2 abertos").
- Aplicar o mesmo resumo às rodadas da Revisão.

## Histórico

- 2026-12-09 — Criação da spec (Issue #40), com as decisões da operadora tomadas por cartões.
