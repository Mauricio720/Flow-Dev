export function emptySessionMessage(position: number) {
  return `A Sessão ${position} está sem tarefas. Adicione tarefas ou remova a sessão.`;
}

export function continueMessage(openNumbers: string[]) {
  return `Mensagem automática do Flow Dev: sua resposta terminou com tarefas não concluídas (${openNumbers.join(", ")}). Continue de onde parou e trabalhe até concluí-las, seguindo o "Como executar" do _tasks.md. Só pare antes disso se precisar de uma decisão minha; nesse caso, termine a resposta com a pergunta.`;
}
