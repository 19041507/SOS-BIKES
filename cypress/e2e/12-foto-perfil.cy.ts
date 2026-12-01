import { conta } from "../support/commands";

describe("Testes de Foto de Perfil", () => {
  beforeEach(() => {
    cy.entrar("ciclista");
    cy.visitar("/ciclista/perfil");
  });

  const fotoPNG = {
    contents: Cypress.Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII=",
      "base64"
    ),
    fileName: "foto-teste.png",
    mimeType: "image/png",
  };

  it("CT61 - Deve aceitar uma imagem PNG válida", () => {
    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .find('input[name="arquivo"]')
      .selectFile(fotoPNG);

    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .contains("button", "Enviar foto")
      .click();

    cy.contains("Foto atualizada.", { timeout: 15000 }).should("be.visible");
  });

  it("CT62 - Deve rejeitar um arquivo PDF", () => {
    const pdf = {
      contents: Cypress.Buffer.from("%PDF-1.4 arquivo de teste"),
      fileName: "documento.pdf",
      mimeType: "application/pdf",
    };

    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .find('input[name="arquivo"]')
      .selectFile(pdf);

    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .contains("button", "Enviar foto")
      .click();

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "imagem");
  });

  it("CT63 - Deve rejeitar imagem acima de 5 MB", () => {
    const imagemGrande = {
      contents: new Uint8Array(5 * 1024 * 1024 + 1),
      fileName: "imagem-grande.png",
      mimeType: "image/png",
    };

    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .find('input[name="arquivo"]')
      .selectFile(imagemGrande);

    cy.contains("h3", "Foto do perfil")
      .closest("form")
      .contains("button", "Enviar foto")
      .click();

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "A imagem deve ter no máximo 5 MB.");
  });
});