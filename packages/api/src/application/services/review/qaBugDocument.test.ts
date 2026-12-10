import { describe, expect, it } from "vitest";
import { parseBugDocument } from "./qaBugDocument";

const COMPLETE_BUG = `# BUG-20261130-footer-links: Links do rodapé ficam colados
- **Status:** open
- **Impact (user-side):** Friction
- **Persona Affected:** Marina
- **Journey Step:** J-email, passo 3

## Summary
Os links parecem uma palavra só.

## Reproduction
- **Charter:** CH-email · **Tour:** Feature Tour
1. Abrir o e-mail.
2. Conferir o rodapé.

**Expected:** Os links aparecem separados.
**Actual:** Os links aparecem colados.

## Evidence
- ![Rodapé no celular](../evidence/footer.png)
![Segunda captura](../evidence/footer-wide.webp)
`;

const REAL_BUG_FIXTURE = `# BUG-20261130-email-footer-links-run-together: Os links do rodapé do e-mail aparecem colados
- **Status:** verified
- **Impact (user-side):** Friction
- **Persona Affected:** Marina
- **Journey Step:** J-work-stage-email-alert, passo 3

## Summary
No rodapé, os links aparecem grudados numa palavra só.

## Reproduction
1. Iniciar a sessão e deixar o agente perguntando.
2. Abrir o e-mail recebido.

**Expected:** Os links aparecem separados.
**Actual:** Os links ficam colados.

## Evidence
- screenshot: ../evidence/rodape.png
`;

describe("parseBugDocument", () => {
  it("V-03a reads template fields, reproduction details, and evidence images", () => {
    expect(parseBugDocument(COMPLETE_BUG)).toEqual({
      title: "Links do rodapé ficam colados",
      impact: "Friction",
      status: "open",
      persona: "Marina",
      journeyStep: "J-email, passo 3",
      details: {
        summary: "Os links parecem uma palavra só.",
        reproduction: "1. Abrir o e-mail.\n2. Conferir o rodapé.",
        expected: "Os links aparecem separados.",
        actual: "Os links aparecem colados.",
      },
      images: [
        { alt: "Rodapé no celular", path: "../evidence/footer.png" },
        { alt: "Segunda captura", path: "../evidence/footer-wide.webp" },
      ],
    });
  });

  it("V-03b returns a null title when the document has no level-one heading", () => {
    expect(parseBugDocument("## Summary\nTexto.").title).toBeNull();
  });

  it("V-03c keeps other fields when impact and status are absent", () => {
    expect(parseBugDocument("# Título\n- **Persona Affected:** Marina\n## Summary\nResumo."))
      .toMatchObject({ title: "Título", impact: null, status: null, persona: "Marina", details: { summary: "Resumo." } });
  });

  it("V-03d reads a real registry-shaped fixture without treating text evidence as an image", () => {
    expect(parseBugDocument(REAL_BUG_FIXTURE)).toMatchObject({
      title: "Os links do rodapé do e-mail aparecem colados",
      impact: "Friction",
      status: "verified",
      details: {
        reproduction: "1. Iniciar a sessão e deixar o agente perguntando.\n2. Abrir o e-mail recebido.",
        actual: "Os links ficam colados.",
      },
      images: [],
    });
  });
});
