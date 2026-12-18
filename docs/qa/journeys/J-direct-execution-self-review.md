# Executar direto e chegar à Publicação com a revisão feita na própria execução

```mermaid
flowchart TD
  A0[Operadora abre o trabalho direto em /projects/:id/work/:taskId] --> A[Clica Iniciar sessão]
  A0b[Ou: cartão de troca PRD → Execução direta pendente na conversa] --> B2
  A --> B[Diálogo mostra o campo Revisão da execução com Mesmo modelo da execução marcado]
  B --> B1{Escolhe o revisor}
  B1 -->|Mesmo modelo| C
  B1 -->|Outro modelo: Agente, Modelo, Esforço| B3{Modelo ainda no catálogo?}
  B2[Cartão de troca mostra o mesmo campo; confirma a troca] --> B3
  B3 -->|não| B4[Erro: O modelo X não está mais disponível. Troque o modelo da revisão. Sessão não abre]
  B3 -->|sim| C[Sessão abre; propõe critérios; cartão Critérios de aceite]
  C --> D[Aprova os critérios; sessão implementa e termina o turno]
  D --> E[Efeito: pedido de revisão automático, à mesma sessão ou a uma sessão Revisão da execução nova no histórico]
  E --> F{Veredito da rodada N}
  F -->|pendente| G[Cartão rodada N · Pendente · Corrigindo; pedido de correção na conversa]
  G --> D
  F -->|bloqueada| H[Ver J-execution-review-blocked-decision]
  F -->|aprovada| I[Cartão Revisão da execução · rodada N · Aprovada · X de X critérios cumpridos + Ver relatório]
  I --> J[Efeitos: sessões encerradas, aviso EV-23 no sino, geração das instruções de teste manual uma vez]
  J --> K[Sem aba Revisão; aba QA com Iniciar QA sem Aguardando você; Publicação liberada sem Aceitar]
  K --> L[Fim real: depois de recarregar, cartão Aprovada, sem aba Revisão, botão Publicar disponível]
  E -.->|fecha o terminal ou sai da página durante o laço| X1[Abandono: o laço segue sozinho; ao voltar a tela mostra o estado atual]
  D -.->|operadora encerra a sessão de execução antes da aprovação| X2[Abandono: revisão para; Publicação segue bloqueada com Publique depois da revisão da execução...]
```

```yaml
journey:
  id: J-direct-execution-self-review
  name: Executar direto e chegar à Publicação com a revisão feita na própria execução
  value_statement: "Uma mudança classificada como direta termina revisada contra os critérios aprovados sem a operadora iniciar a Revisão completa, e ela publica assim que a revisão aprova."
  personas: [Marina, Caio, Lia, Bruno]
  entry_points:
    - url: /projects/<projectId>/work/<taskId> → Iniciar sessão
      origin: in-app-nav
    - url: /projects/<projectId>/work/<taskId> → cartão de troca para Execução direta na conversa
      origin: in-app-nav
  actions:
    - step: 1
      verb: abre o diálogo Iniciar sessão (ou o cartão de troca)
      expected_observable: grupo "Revisão da execução" com "Mesmo modelo da execução" marcado; "Outro modelo" mostra Agente, Modelo e Esforço
    - step: 2
      verb: inicia a sessão e aprova os critérios
      expected_observable: a sessão implementa; nenhuma revisão é pedida antes da aprovação
    - step: 3
      verb: espera, sem agir
      expected_observable: pedido de revisão automático; no modo outro modelo, sessão "Revisão da execução" no histórico
    - step: 4
      verb: acompanha as rodadas
      expected_observable: rodada pendente vira pedido de correção na conversa e nova rodada
    - step: 5
      verb: abre "Ver relatório" no cartão aprovado
      expected_observable: conteúdo do revisao.md com veredito e tabela por critério
    - step: 6
      verb: vai para Publicação
      expected_observable: sem aba Revisão, Publicar disponível sem "Aceitar"; QA opcional sem "Aguardando você"
  goal:
    observable: cartão "Revisão da execução · rodada N · Aprovada" e Publicação liberada
    side_effects: [linha em task_execution_reviews com rodadas, sessões encerradas, aviso EV-23 sem EV-09, pedido único de instruções de teste manual]
  true_end_state: depois de recarregar a página, o cartão continua Aprovada com o relatório, a aba Revisão não existe e Publicar está disponível
  exit:
    natural: a operadora publica (fluxo de Publicação) ou inicia a QA opcional
  abandonment:
    - at_step: 3
      how: fecha o terminal ou a aba do navegador enquanto a revisão roda
      resume: ao voltar, o cartão mostra a rodada e o estado atuais sem ação dela
    - at_step: 4
      how: encerra a sessão de execução antes da aprovação
      resume: a revisão para; a Publicação continua bloqueada; uma sessão nova começa revisão nova
  crosses: [diálogo de abertura, cartão de troca, worker de sessões, runtime do agente, banco, sino de avisos, abas do trabalho]
```

## Cobertura da taxonomia

- Jornadas: caminho de valor com outro revisor (`EXEC-other-reviewer-fixes-then-approves`) e com o mesmo modelo (`EXEC-same-model-review-approves`), fim real depois de recarregar (`EXEC-publication-waits-for-review`).
- Funcionais: campo do revisor e padrão (`EXEC-reviewer-field-default-same`), troca de rota (`EXEC-route-switch-keeps-reviewer`), Publicação, QA opcional (`EXEC-qa-optional-after-review`), instruções de teste manual (`TEST-guide-after-direct-execution`).
- Experienciais: cartão e relatório legíveis; teclado e leitor de tela em `EXEC-review-card-keyboard-reader`; avisos no sino em `EXEC-bell-notices-review-outcome`.
- Borda e erro: modelo fora do catálogo (`EXEC-reviewer-model-left-catalog`), sessão encerrada no meio (`EXEC-execution-ended-mid-review`), laço enquanto ela está fora (`EXEC-review-runs-while-away`), turno do revisor sem bloco (`EXEC-reviewer-turn-without-block`).
- Transversais: regressão do fluxo antigo e da rota com spec em `EXEC-legacy-direct-work-keeps-review`; permissão de leitura em `EXEC-reader-sees-card-only`. Tela do trabalho é desktop (DESIGN.md): 375 px fica fora, sem cenário. Revisor Codex/Claude real e e-mail/Telegram reais só com contas reais (`blocked-verify` nos cenários).
