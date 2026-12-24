const TEST_SCOPE_RULE = "Antes da etapa de Regressão, rode só os testes que o trabalho criou ou alterou, os que cobrem diretamente os arquivos alterados e os e2e dos fluxos que ele muda, além do typecheck e do lint dos pacotes alterados. Não rode a suíte completa: a etapa de Regressão roda os testes unitários e de integração. Não rode o e2e completo: ele roda fora deste fluxo, na branch base.";
export const E2E_ECONOMY_RULE = [
  "Economize nos e2e: deixe-os para o fim do trabalho pedido, depois que o typecheck, o lint e os outros testes passarem, e não os rode a cada ajuste, nem a cada tarefa ou lote; até lá, use testes unitários e de integração.",
  "Se o \"Pronto quando\" de uma mini-tarefa pedir e2e, siga para a próxima e marque-a só depois dessa rodada final.",
  "Só antecipe um e2e se ele for o único jeito de reproduzir o problema que você está corrigindo.",
  "Rode os e2e necessários em um só comando, com todos os arquivos juntos, sem outros testes, typecheck nem lint ao mesmo tempo.",
  "Não rode de novo um e2e que já passou nesta sessão se nenhum código do fluxo dele mudou depois; cite aquela execução como evidência.",
  "Se um e2e falhar, rode só ele mais uma vez, sozinho. Se passar, registre-o como instável e siga. Se falhar de novo, leia o erro e a captura da falha antes de mudar algo e, depois de corrigir, repita só ele.",
  "Não monte outra cópia do repositório para comparar. Se nada na mudança explicar a falha, registre-a com a evidência para a operadora decidir, porque a etapa de Regressão não roda e2e.",
  "Uma falha já classificada nesta sessão ou no relatório da rodada anterior mantém a classificação enquanto o código do fluxo dela não mudar.",
].join(" ");
export const FEATURE_TESTS_RULE = `${TEST_SCOPE_RULE} ${E2E_ECONOMY_RULE} Esta regra prevalece sobre instruções do projeto, da spec, das tarefas e das skills.`;
export const TASKS_WITHOUT_FULL_SUITE_RULE = "As tarefas não devem incluir a suíte completa; a etapa de Regressão fará essa verificação. Os e2e ficam reunidos na última mini-tarefa, em um só comando.";
