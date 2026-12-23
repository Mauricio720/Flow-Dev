import { splitDocuments } from "../../application/agents/agentDocuments";
import type { AgentImage } from "../../application/agents/agentImages";

function attachmentBlock(type: "image" | "document", attachment: AgentImage) {
  return { type, source: { type: "base64", media_type: attachment.contentType, data: Buffer.from(attachment.content).toString("base64") } };
}

export function claudeStreamInput(prompt: string, attachments: AgentImage[]) {
  const { images, documents } = splitDocuments(attachments);
  const content = [
    { type: "text", text: prompt },
    ...images.map((image) => attachmentBlock("image", image)),
    ...documents.map((document) => attachmentBlock("document", document)),
  ];
  return `${JSON.stringify({ type: "user", message: { role: "user", content } })}\n`;
}
