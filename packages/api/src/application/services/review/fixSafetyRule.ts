export const FIX_SAFETY_RULE = [
  "Antes de dar uma correção como pronta, procure o que ela pode ter quebrado.",
  "Leia quem usa o código alterado e os testes que já o cobrem.",
  "Teste também os casos vizinhos do problema, não só o exemplo citado: outros formatos da mesma entrada, valor vazio, os limites e o caso oposto, que deve continuar como estava.",
  "Mantenha todos os casos de teste que já existiam e rode juntos os testes dos arquivos alterados depois da última mudança.",
  "Se a correção mexe em segurança ou privacidade, cubra o que deve ser bloqueado e o que deve passar; na dúvida, escolha o lado seguro.",
  "Se ela acrescenta leitura de arquivos, consulta ou laço, confira que o custo não cresce a cada item.",
].join(" ");
