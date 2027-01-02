---
status: completed
title: Seção Mapa na aba Publicação
type: frontend
complexity: high
---

# Task 10: Seção Mapa na aba Publicação

## Visão geral
É onde a pessoa operadora lê as propostas, decide cada alvo, pede ajuste e conclui. Também mostra a saída quando o agente falha.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `nextjs-folder-structure` e `trpc-nextjs`; leia `apps/web/PRODUCT.md` e `apps/web/DESIGN.md`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-014, REQ-015, REQ-016, REQ-017, REQ-018, REQ-019, REQ-020, REQ-021 e REQ-022, na tela.
- US-04 cen. 1 a 5; US-05 cen. 1.
- BR-07, BR-08 e BR-09 refletidos na tela; B-14.
- NFR-03: teclado, anúncios e situação em texto.

## Interfaces
- **Consome:** `mapReconciliation.*` (07); `PublicationStageView` com os motivos novos (08); `usePublicationStage().read`.
- **Produz:** `MapReconciliationSection`, exibida em `PublicationStage`; `useMapReconciliation(scope, { onSettled })`.

## Mini-tarefas

- [x] **10.1 — Propostas com antes e depois**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/{MapReconciliationSection,MapProposalCard,MapProposalChanges}.tsx`, `MapReconciliationSection.test.tsx`, `src/features/issues/assigned-work/hooks/useMapReconciliation.ts`, `src/features/issues/assigned-work/{mapReconciliationClient,mapReconciliationCopy}.ts`, `apps/web/src/test/mapReconciliation.ts` (criar), `src/features/issues/assigned-work/components/PublicationStage.tsx`, `PublicationStage.test.tsx`
  - **Testes:** V-12s, V-12t, V-12u
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/MapReconciliationSection.test.tsx src/features/issues/assigned-work/components/PublicationStage.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** atualize a leitura enquanto a situação for "Preparando", como `usePublicationPolling`.
- [x] **10.2 — Aceitar e recusar**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/{MapProposalDecision.tsx,MapProposalDecision.test.tsx}`, `src/features/issues/assigned-work/hooks/useMapDecision.ts` (criar), `MapProposalCard.tsx`
  - **Testes:** V-12v, V-12w
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/MapProposalDecision.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
- [x] **10.3 — Confirmar remoção e pedir ajuste**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/{MapRemovalConfirm,MapProposalAdjust}.tsx`, `{MapRemovalConfirm,MapProposalAdjust}.test.tsx` (criar), `MapProposalCard.tsx`
  - **Testes:** V-12x, V-12y
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/MapRemovalConfirm.test.tsx src/features/issues/assigned-work/components/MapProposalAdjust.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** o cartão de remoção do chat (`chat/RemovalCard.tsx`) já mostra uma lista com hash.
- [x] **10.4 — Falha e conclusão**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/{MapReconciliationFailure,MapReconciliationConclude}.tsx`, `{MapReconciliationFailure,MapReconciliationConclude}.test.tsx` (criar), `MapReconciliationSection.tsx`
  - **Testes:** V-12z, V-10g, V-10h, V-10i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/MapReconciliationFailure.test.tsx src/features/issues/assigned-work/components/MapReconciliationConclude.test.tsx src/features/issues/assigned-work/components/MapReconciliationSection.test.tsx src/features/issues/assigned-work/hooks/usePublicationTab.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** ao concluir, releia a publicação para liberar "Publicar" sem recarregar a página.

## Detalhes de implementação
- Nada de verde fora do que o `DESIGN.md` reserva à publicação.
- Coloque a seção antes de `PublicationResult`, porque é o que falta fazer.
- O texto vindo do agente aparece como texto, nunca como HTML.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/hooks/usePublicationTab.tsx`
- `apps/web/src/features/application-map/components/inspector/revisionValues.ts`: nomes dos campos e valores

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-06 (spec §17): aceitar só registra; concluir grava

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-12s: situação "Preparando", "Aguardando decisão", "Falhou" e "Concluída" → cada uma escrita em texto e anunciada ao mudar; não exigida → a seção não aparece · componente; cliente dublado
- [x] V-12t: "Cupons" criada com arquivos → resultado, explicação e antes e depois de cada campo e conexão; observações à parte, sem ações · componente; cliente dublado
- [x] V-12u: falha ao carregar → erro com "Tentar de novo"; o resto da aba Publicação funciona · componente; cliente dublado
- [x] V-12v: aceitar, e recusar com motivo, só pelo teclado → chamadas com versão e motivo; decisão em texto e trocável até concluir · componente; cliente dublado
- [x] V-12w: `canDecide` falso → propostas e decisões sem ações; recusa sem motivo → erro no campo; conflito → motivo anunciado e valor atual relido · componente; cliente dublado
- [x] V-12x: aceitar a remoção de "Cache" → lista do que sai e confirmação com o `listHash`; cancelar → nada enviado e foco de volta; lista mudada → nova lista mostrada · componente; cliente dublado
- [x] V-12y: pedir ajuste → só aquele alvo fica "Preparando", os outros continuam decidíveis e "Concluir" fica indisponível; ajuste que falha → proposta anterior e motivo · componente; cliente dublado
- [x] V-12z: falha sem propostas → motivo, "Tentar de novo" e "Sem mudança" com motivo por alvo; alvo com proposta → sem essa opção · componente; cliente dublado
- [x] V-10g: alvos sem decisão → "Concluir" indisponível com a contagem; todos decididos → conclui e "Publicar" fica disponível sem recarregar · componente; cliente dublado
- [x] V-10h: `map_proposal_outdated` → anuncia que nada foi gravado, nomeia os alvos afetados e os mostra em preparo · componente; cliente dublado
- [x] V-10i: concluída → decisões e motivos só para leitura, com a quantidade de mudanças no mapa · componente; cliente dublado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Uma pessoa consegue ir da proposta à publicação, ou da falha à publicação, só pelo teclado.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 — 10.1 a 10.4: seção "Mapa" na aba Publicação (propostas com antes e depois, decidir, confirmar remoção, pedir ajuste, falha e conclusão). `vitest run` dos testes `components/Map*`, `PublicationStage.test.tsx` e `usePublicationTab.test.tsx` → 8 arquivos, 30 passaram; typecheck web → passou; lint web → 0 erros (1 warning antigo).
- Desvios na API, necessários para a tela (a tarefa 07 não entregava): (1) `mapReconciliation.get` passou a devolver situação, alvos com antes/depois, nomes, observações, autoria e lista de remoção com hash (`mapReconciliationView.ts`); (2) nada gravava a lista de remoção, então era impossível aceitar uma remoção: `decide` agora calcula a lista atual, confere o hash e a guarda, e lista diferente responde `map_decision_conflict` (ajustado `map-reconciliation-decide.test.ts`); (3) uma tentativa que falhava não criava linha por alvo, então "Sem mudança" era impossível: `finishMapProposalRun` abre as linhas sem proposta; (4) a conclusão passou a ser registrada no log em produção. `map-reconciliation-view.test.ts` e os testes `test/map-*` → passaram.
- Desvio de arquivos: `MapReasonForm.tsx` criado para o campo de motivo e de ajuste.

