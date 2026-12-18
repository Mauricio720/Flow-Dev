# Encontrar as instruções de teste prontas ao fim da execução

```mermaid
flowchart TD
  A[Operadora abre o trabalho em /projects/:id/work/:taskId] --> B{Execução concluída?}
  B -->|tarefas incompletas ou última sessão falhou| B1[Mesmas abas de antes, sem Teste manual; aba inicial igual]
  B -->|PRD: sessão conclui a última tarefa| C[Efeito: sessão de geração abre com agente, modelo e esforço dessa sessão]
  B -->|Direta antiga: Flow Dev encerra a sessão da rota após a aprovação dos critérios| C
  B -->|Direta nova: revisão da execução aprovada ou pendências aceitas| C
  C --> D[Aba Teste manual surge entre QA e Publicação: barra Gerando as instruções de teste + Ver terminal]
  D --> D1{A sessão pergunta algo?}
  D1 -->|sim| D2[Aba fica Aguardando você; operadora responde no terminal]
  D2 --> E
  D1 -->|não| E{Relatório válido?}
  E -->|não: sem arquivo, sem seção, > 100 KB, interrompida| F[Barra A geração falhou: motivo; corpo explica quando gera de novo]
  E -->|sim| G[Efeito: versão gravada no banco, arquivo apagado, sessão encerrada]
  G --> H[Barra Instruções prontas · geradas em dd/mm hh:mm]
  H --> I[Teste local: passos de preparo, O que testar, Como testar]
  H --> J[Produção: Variáveis de ambiente só com nomes, Migrations, Pacotes, Outros; vazias dizem Nada]
  I --> K[Fim real: recarregar a página mostra a mesma versão, e a aba continua lá]
  J --> K
  H --> L[Leitora: mesma aba e sub-abas, sem Abrir para testar; terminal só leitura]
  D -.->|sai da página durante a geração| X1[Abandono: ao voltar, a aba mostra o estado atual sem pedir nada]
```

```yaml
journey:
  id: J-find-manual-test-instructions
  name: Encontrar as instruções de teste prontas ao fim da execução
  value_statement: "A operadora termina a execução e já tem um roteiro curto para testar a feature e a lista do que levar para produção, sem montar nada sozinha."
  personas: [Marina, Caio, Lia, Bruno]
  entry_points:
    - url: /projects/<projectId>/work/<taskId> → aba Teste manual
      origin: in-app-nav
  actions:
    - step: 1
      verb: conclui a última tarefa pelo plano (ou a execução direta encerra; no fluxo novo, a revisão da execução aprova)
      expected_observable: a aba Teste manual aparece entre QA e Publicação com "Gerando as instruções de teste" e "Ver terminal"
    - step: 2
      verb: abre "Ver terminal"
      expected_observable: o dialog mostra a sessão "Instruções de teste manual"; perguntas viram "Aguardando você"
    - step: 3
      verb: espera a geração terminar
      expected_observable: a barra passa a "Instruções prontas · geradas em dd/mm hh:mm"
    - step: 4
      verb: lê Teste local e Produção
      expected_observable: seções fixas, "Nada" nas vazias, variáveis só com nome
  goal:
    observable: instruções prontas visíveis nas duas sub-abas
    side_effects: [sessão manual_test aberta e encerrada, versão gravada em task_manual_test_guides, arquivo .flow-spec/teste-manual apagado]
  true_end_state: depois de recarregar, a aba continua no mesmo lugar com a mesma versão, e a aba inicial do trabalho não virou Teste manual
  exit:
    natural: a operadora segue para "Abrir para testar" (J-open-project-for-testing) ou para Publicação
  abandonment:
    - at_step: 3
      how: fecha a aba do navegador enquanto a geração roda
      resume: ao voltar, vê o estado atual (gerando, pronta ou falhou) sem ação dela
  crosses: [worker de sessões, runtime do agente, banco, tela do trabalho]
```

## Cobertura da taxonomia

- Jornadas: PRD (`TEST-guide-ready-after-last-task`) e direta (`TEST-guide-after-direct-execution`), com fim real depois de recarregar.
- Funcionais: seções fixas, "Nada", variáveis só com nome, aba inicial inalterada (`TEST-no-tab-before-execution-done`).
- Experienciais: estados da barra e terminal da geração (`TEST-generation-session-asks-operator`); teclado e leitor de tela (`TEST-tab-keyboard-screen-reader`).
- Borda e erro: relatório inválido e falha sem versão (`TEST-generation-fails-without-version`); execução incompleta ou falha (`TEST-no-tab-before-execution-done`); permissão da leitora (`TEST-reader-sees-instructions-only`).
- Transversais: o layout das abas foi tocado, mas a tela do trabalho é desktop (DESIGN.md); 375 px fica fora deste ciclo, sem cenário. Regressão das abas vizinhas coberta em `TEST-no-tab-before-execution-done`.
