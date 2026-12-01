describe("Foto de perfil do ciclista", () => {
  beforeEach(() => {
    cy.entrar("ciclista");
    cy.visitar("/ciclista/perfil");
  });

  /** Escolhe o arquivo no formulário "Foto do perfil" e clica em "Enviar foto". */
  const enviarFoto = (arquivo: string | Cypress.FileReference) => {
    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .within(() => {
        cy.get('input[name="arquivo"]').selectFile(arquivo);
        cy.contains("button", "Enviar foto").click();
      });
  };

  it("CT74 - [positivo] aceita uma imagem PNG válida", () => {
    enviarFoto("cypress/fixtures/foto-perfil.png");

    cy.contains("Foto atualizada.").should("be.visible");
    cy.evidencia("CT74 - foto PNG aceita");
  });

  it("CT75 - [negativo] recusa um arquivo PDF", () => {
    enviarFoto({
      contents: Cypress.Buffer.from("%PDF-1.4 arquivo de teste"),
      fileName: "documento.pdf",
      mimeType: "application/pdf",
    });

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Use uma imagem JPG, PNG ou WebP.");
    cy.evidencia("CT75 - PDF recusado");
  });

  it("CT76 - [negativo] recusa imagem acima de 5 MB", () => {
    enviarFoto({
      contents: new Uint8Array(5 * 1024 * 1024 + 1),
      fileName: "imagem-grande.png",
      mimeType: "image/png",
    });

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "A imagem deve ter no máximo 5 MB.");
    cy.evidencia("CT76 - imagem acima de 5 MB recusada");
  });
});
