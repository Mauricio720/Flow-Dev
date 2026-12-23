export const IMAGE_COPY = {
  insert: "Inserir imagem",
  hint: "Também dá para colar ou arrastar imagens no campo. Elas vão para a branch flow-dev-assets do repositório quando a Issue for publicada.",
  uploading: "Enviando imagem…",
  inserted: "Imagem inserida no texto.",
};

export const ATTACHMENT_COPY = {
  attach: "Anexar imagem ou PDF",
  list: "Arquivos anexados",
  uploading: "Enviando arquivo…",
  removeImage: "Remover imagem",
  removePdf: "Remover PDF",
  hint: "As imagens vão para a Issue, na seção Imagens anexadas, quando ela for publicada.",
  pdfHint: "O PDF serve de contexto para o agente e não vai para a Issue publicada.",
  sent: "Imagem anexada",
  sentPdf: "PDF anexado",
};

const FALLBACK_FAILURE = "Não foi possível enviar a imagem. Tente de novo.";

const FAILURE_COPY: Record<string, string> = {
  unsupported_image_type: "Formato não aceito. Use PNG, JPEG, GIF ou WebP.",
  image_too_large: "A imagem passa de 5 MB. Reduza o tamanho e tente de novo.",
  unsupported_attachment_type: "Formato não aceito. Use PNG, JPEG, GIF, WebP ou PDF.",
  pdf_too_large: "O PDF passa de 10 MB. Reduza o tamanho e tente de novo.",
  pdf_too_long: "O PDF passa de 30 páginas. Envie só as páginas necessárias.",
  pdf_unreadable: "Não foi possível ler o PDF. Verifique se ele abre e se não tem senha.",
  pdf_reader_unavailable: "A leitura de PDF não está disponível neste computador. Instale o pacote poppler-utils.",
  image_limit: "Esta tarefa já tem o máximo de 30 anexos.",
  message_image_limit: "Cada mensagem aceita até 10 anexos.",
  task_complete: "A Issue já foi publicada e não aceita novas imagens.",
  author_required: "Somente a pessoa autora pode inserir imagens nesta tarefa.",
  session_required: "Entre novamente para inserir imagens.",
};

export function imageFailureCopy(reason: string) {
  return FAILURE_COPY[reason] ?? FALLBACK_FAILURE;
}
