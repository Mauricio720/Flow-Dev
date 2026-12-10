export function validManualTestReport(testStep: string) {
  const fence = "```";
  return `# Teste manual — Issue #41\n## Preparar\n\n${fence}flow-dev-teste-manual\nurl: http://localhost:3000/settings\n- pnpm dev\n${fence}\n## O que testar\nFiltro de estado.\n## Como testar\n${testStep}\n## Produção\n### Variáveis de ambiente\nNada.\n### Migrations\nNada.\n### Pacotes\nNada.\n### Outros\nNada.`;
}
