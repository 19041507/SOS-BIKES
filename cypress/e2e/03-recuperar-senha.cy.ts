import { conta } from "../support/commands";

describe("Recuperação de senha", () => {
  it("CT20 - [positivo] pede o link de nova senha e recebe a confirmação de envio", () => {
    // E-mail descartável: a resposta é a mesma com ou sem conta, e nenhum e-mail real é incomodado.
    const email = `sosbikes-qa-recuperar-${Date.now()}@mailinator.com`;
    cy.visitar("/recuperar-senha");
    cy.contains("h1", "Recuperar senha").should("be.visible");
    cy.get("#email").type(email);
    cy.evidencia("CT20-1 recuperar senha preenchido");
    cy.contains("button", "Enviar link").click();

    cy.get('[role="status"]', { timeout: 30_000 }).within(() => {
      cy.contains("h2", "Confira seu e-mail");
      cy.contains("strong", email);
    });
    cy.evidencia("CT20-2 confira seu e-mail");
    cy.contains("a", "Voltar para o login").click();
    cy.location("pathname").should("eq", "/");
  });

  it("CT21 - [negativo] e-mail inválido não é enviado", () => {
    cy.visitar("/recuperar-senha");
    cy.contains("button", "Enviar link").click();
    cy.get("#email-erro").should("have.text", "Informe um e-mail válido.");
    cy.get("#email").type("nao-e-email");
    cy.get("#email-erro").should("not.exist");
    cy.contains("button", "Enviar link").click();
    cy.get("#email-erro").should("have.text", "Informe um e-mail válido.");
    cy.contains("Confira seu e-mail").should("not.exist");
    cy.evidencia("CT21 e-mail invalido");
  });

  it("CT22 - [positivo] \"Esqueci minha senha\" após erro no login já traz o e-mail preenchido", () => {
    const { email } = conta("ciclista");
    cy.visitar("/");
    cy.preencherLogin("ciclista", email, "senha-errada-123");
    cy.contains("a", "Esqueci minha senha").click();

    cy.location("pathname").should("eq", "/recuperar-senha");
    cy.get("#email").should("have.value", email);
  });

  it("CT23 - [negativo] link de recuperação vencido mostra aviso", () => {
    cy.visitar("/recuperar-senha?link=invalido");
    cy.get('[role="alert"]').should("have.text", "O link expirou ou já foi usado. Peça um novo abaixo.");
    cy.evidencia("CT23 link vencido");
  });

  it("CT24 - [negativo] /nova-senha sem o link do e-mail volta para a recuperação", () => {
    cy.visitar("/nova-senha");
    cy.location("pathname").should("eq", "/recuperar-senha");
    cy.location("search").should("eq", "?link=invalido");
    cy.contains("O link expirou ou já foi usado.").should("be.visible");
  });

  it("CT25 - [positivo] link \"Entrar\" volta ao login", () => {
    cy.visitar("/recuperar-senha");
    cy.contains("a", /^Entrar$/).click();
    cy.location("pathname").should("eq", "/");
  });

  it("CT26 - [positivo] aviso de senha alterada e de link de confirmação inválido no login", () => {
    cy.visitar("/?senha=alterada");
    cy.contains("Senha alterada. Entre com a senha nova.").should("be.visible");
    cy.visitar("/?confirmacao=invalida");
    cy.contains("O link de confirmação expirou ou já foi usado.").should("be.visible");
  });
});
