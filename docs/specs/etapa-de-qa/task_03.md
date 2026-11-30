---
status: completed
title: "Captura segura e persistência das imagens da rodada"
type: backend
complexity: high
---

# Task 03: Captura segura e persistência das imagens da rodada

## Visão geral
Extrair citações de imagem e armazenar conteúdo ou motivo por caminho/rodada. A leitura binária deve conter caminhos reais dentro do checkout e manter uma rodada válida mesmo quando todas as imagens falham.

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
- **REQ-040**: Ao registrar relatório, DEVE guardar imagens citadas ou o motivo segundo §7.6.
- **NFR-01**: DEVE conter leitura no checkout por realpath; o serviço de leitura autorizada será conectado na tarefa 05.
- **NFR-04**: DEVE limitar a 40 imagens de até 5.242.880 bytes por rodada.
- **B-03**: 45 imagens DEVEM produzir 40 conteúdos e 5 falhas limit.
- **B-04**: Travessia para fora e symlink externo NÃO DEVEM ser lidos.
- **B-05**: Texto com extensão .png DEVE falhar como not_image.
- **B-06**: Citação repetida DEVE gerar uma linha e poder aparecer em dois pontos do relatório.
- **DEC-02**: Capturas DEVEM ser copiadas para o banco ao fim da rodada.

## Interfaces
- Consome: task_qa_images, round_id e versão capturada do relatório (Markdown + reportPath).
- Produz: qaImageRefs, qaImageCapture; QaImageFailure = outside|not_found|not_image|too_large|limit; qaImageDao e DrizzleQaImageDao.
- Produz: CheckoutFileReader.readBinary({ checkoutPath, path }) com bytes ou falha e verificação de contenção; manter read/listTopLevelMarkdown compatíveis. Captura aceita contexto transacional da rodada.

## Mini-tarefas

- [x] **03.1 — Resolver referências e deduplicar na ordem do relatório**
  - **Arquivos:** `packages/api/src/application/services/review/qaImageRefs.ts (criar)`; `packages/api/src/application/services/review/qaImageRefs.test.ts (criar)`.
  - **Testes:** V-07a, V-07b, V-07c.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/qaImageRefs.test.ts` passa, com resultado registrado.

- [x] **03.2 — Ler binários com contenção e limite antes da alocação**
  - **Arquivos:** `packages/api/src/application/terminal/checkoutFileReader.ts`; `packages/api/src/infra/terminal/fsCheckoutFileReader.ts`; `packages/api/src/infra/terminal/checkoutBinaryRead.ts (criar se necessário)`; `packages/api/test/checkout-file-reader.test.ts`; `packages/api/test/qa-binary-reader.test.ts (criar)`.
  - **Testes:** V-07d, V-07e, V-07f.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-binary-reader.test.ts test/checkout-file-reader.test.ts` passa, com resultado registrado.
  - **Nota:** Atualizar implementações e fakes do port para continuar compilando; read de Markdown continua com limite de 1 MB e comportamento atual.

- [x] **03.3 — Conferir assinatura e gravar conteúdo ou falha**
  - **Arquivos:** `packages/api/src/application/services/review/qaImageCapture.ts (criar)`; `packages/api/src/application/services/review/qaImageType.ts (criar)`; `packages/api/src/application/services/review/qaImageCapture.test.ts (criar)`; `packages/api/src/application/database/dao/qaImageDao.ts (criar)`; `packages/api/src/infra/database/dao/review/drizzleQaImageDao.ts (criar)`; `packages/api/test/qa-image-capture.test.ts (criar)`.
  - **Testes:** V-07g, V-07h, V-07i.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/qaImageCapture.test.ts`. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts` passa, com resultado registrado.

- [x] **03.4 — Oferecer captura transacional tolerante a falhas individuais**
  - **Arquivos:** `packages/api/src/application/services/review/qaImageCapture.ts`; `packages/api/src/infra/database/dao/review/drizzleQaImageDao.ts`; `packages/api/test/qa-image-capture.test.ts`.
  - **Testes:** V-07j, V-07k.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts`. `pnpm --dir packages/api typecheck` passa, com resultado registrado.
  - **Nota:** A leitura do FS pode preparar os dados antes da transação; gravação das imagens e da rodada usa a mesma transação. Erros de imagem são dados; falha de banco não deve ser silenciada como imagem ausente.

## Detalhes de implementação
Espelhar contenção de FsCheckoutFileReader.read e checks de schema/tasks/images.ts. Não usar task_images para evidências. Separar extração, assinatura, leitura e persistência para respeitar 100 linhas por arquivo e 30 por função. A task 04 conecta a captura ao fechamento real da rodada; a task 05 conecta a leitura com autorização.

### Arquivos relevantes
- `spec.md`, em especial §7, §13–§16 e §23: contrato e oráculos.
- `_tasks.md`: dependências, ondas, controle e cobertura.
- `packages/api/src/application/services/review/` e `packages/api/test/review-cycle-*.test.ts`: padrão a preservar.

### Arquivos afetados
Os arquivos estão enumerados por mini-tarefa acima. Helpers e testes novos devem permanecer na pasta da responsabilidade e respeitar o limite de tamanho; registre cada extração necessária no log.

### Decisões relacionadas
- DEC-02: conforme §17 da spec e o escopo desta tarefa.

## Premissas
Nenhuma em aberto. Decidido pela operadora em 2026-11-29 e já na spec (§7.6, NFR-01): a citação é resolvida relativa ao diretório do relatório, e ".." é aceito enquanto o caminho resolvido (com links simbólicos seguidos) ficar dentro do checkout; o que sai vira `outside`. O `unreadable` de `CheckoutRead` é traduzido para `not_found`, sem expor detalhes do host.

## Testes atribuídos
- [ ] **V-07a**: Relatório docs/qa/reports/x.md cita ../evidence/x.png → sourcePath docs/qa/evidence/x.png; duas citações equivalentes geram uma entrada na ordem da primeira · extrator real.
- [ ] **V-07b**: Citações http(s) → não geram download nem linha de captura; destino absoluto/que escapa ao checkout → outside · resolução real.
- [ ] **V-07c**: 45 caminhos únicos e citações repetidas intercaladas → primeiros 40 elegíveis à leitura e cinco limit; duplicatas não consomem nova posição · extrator/captura reais.
- [ ] **V-07d**: Arquivo dentro do checkout versus caminho que sai e symlink externo → somente arquivo contido é lido; externos retornam outside sem bytes · filesystem temporário real.
- [ ] **V-07e**: Imagem com exatamente 5.242.880 bytes versus 5.242.881 → primeira aceita, segunda too_large, sem carregar arquivo excessivo inteiro · filesystem real.
- [ ] **V-07f**: Arquivo ausente → not_found; arquivo existente mas ilegível (permissão negada) → not_found (§7.6), sem derrubar a captura · filesystem real.
- [ ] **V-07g**: PNG/JPEG/GIF/WebP válidos com extensão qualquer → tipo da assinatura, bytes, tamanho e sha256 persistidos; texto .png e assinatura não suportada → not_image · leitor/captura e Postgres reais.
- [ ] **V-07h**: Arquivos ausentes, externos, grandes e excedentes → linha de falha correspondente com conteúdo nulo; duplicata conserva uma única linha por rodada · captura e Postgres reais.
- [ ] **V-07i**: PNG citado em rodadas distintas → uma cópia por rodada com origem deduplicada somente na própria rodada · Postgres real.
- [ ] **V-07j**: Todas as citações falham por motivos de imagem → captura retorna mapa de falhas completo e permite registrar a rodada · captura/DAO e Postgres reais.
- [ ] **V-07k**: Erro de persistência provoca rollback da transação de rodada/imagens → nenhum registro parcial fica visível; retry não duplica origens · Postgres real, falha controlada de escrita.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

- 2026-11-29 · 03.1 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/qaImageRefs.test.ts` → passou (1 arquivo, 3 testes). A primeira execução revelou que `posix.join` normaliza destinos absolutos como relativos; o extrator foi ajustado para marcá-los `outside`. Testes cobrem URL externa ignorada, contenção lexical, caminhos relativos e equivalentes, ordem da primeira ocorrência e corte das 45 referências únicas em 40 + 5 `limit`.

- 2026-11-29 · 03.2 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-binary-reader.test.ts test/checkout-file-reader.test.ts` → passou (2 arquivos, 10 testes). Leitura binária usa `realpath`, rejeita escape e symlink externo, verifica tamanho via `stat` antes de alocar buffer fixo de 5 MB + 1 byte e mantém a leitura Markdown existente. Primeira execução só revelou diferença de comparação `Buffer`/`Uint8Array` no teste; o oráculo passou a comparar os bytes observáveis.

- 2026-11-29 · 03.3 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/qaImageCapture.test.ts` → passou (1 arquivo, 2 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts` → passou (1 arquivo, 3 testes). Assinaturas PNG/JPEG/GIF/WebP determinam o tipo independentemente da extensão; conteúdo, tamanho e SHA-256 e falhas são persistidos no DAO novo. Postgres real cobre deduplicação por rodada e repetição da mesma origem em rodadas distintas.

- 2026-11-29 · 03.4 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts` → passou (1 arquivo, 5 testes); `pnpm --dir packages/api typecheck` → passou. `QaImageCapture.capture` aceita um writer fornecido pelo contexto transacional; erro de gravação propaga ao chamador. Postgres real confirma que imagens indisponíveis persistem como falhas sem impedir a rodada, falha no banco reverte rodada e imagens, e retry não duplica a origem.

- 2026-11-29 · Gates finais de 03: `pnpm --dir packages/api test` → passou (172 arquivos, 1.094 testes); `pnpm --dir packages/api test:integration` → passou (273 arquivos passaram, 2 já pulados; 1.162 testes passaram, 5 já pulados); `pnpm lint` → passou; typecheck passou no Pronto quando de 03.4.
- 2026-11-29 · Confirmação para conclusão: os dois comandos do Pronto quando de 03.4 rerodados passaram — integração `test/qa-image-capture.test.ts` (1 arquivo, 5 testes) e `pnpm --dir packages/api typecheck`.

### Verificação após a review-001 — 2026-11-29
- Nenhuma correção específica de captura de imagens foi necessária nesta tarefa. A gravação de rodada sem versão de relatório grande continua sem imagens; a autorização de leitura passou a preceder a busca do binário na task_05.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-rounds.test.ts` → 5 testes, saída 0; `pnpm --dir packages/api test:integration` → 1.207 testes passando, 5 opt-in pulados, saída 0.
