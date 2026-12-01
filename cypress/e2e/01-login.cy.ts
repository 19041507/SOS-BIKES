import { conta } from "../support/commands";

describe("Login", () => {
  beforeEach(() => {
    cy.visitar("/");
    cy.contains("h1", "Entrar").should("be.visible");
  });

  it("CT01 - [positivo] ciclista entra com e-mail e senha válidos", () => {
    const { email, senha } = conta("ciclista");
    cy.contains("label", "Sou ciclista").click();
    cy.get("#email").type(email);
    cy.get("#password").type(senha, { log: false });
    cy.evidencia("CT01-1 login do ciclista preenchido");
    cy.contains("button", /^Entrar$/).click();

    cy.location("pathname", { timeout: 30_000 }).should("eq", "/ciclista");
    cy.contains("h1", "Sua bike deu problema no caminho?").should("be.visible");
    cy.get('nav[aria-label="Principal"]').first().within(() => {
      cy.contains("a", "Pedir socorro").should("have.attr", "aria-current", "page");
      cy.contains("a", "Meus chamados");
      cy.contains("a", "Favoritos");
      cy.contains("a", "Meu perfil");
    });
    cy.evidencia("CT01-2 area do ciclista");
  });

  it("CT02 - [positivo] mecânico entra selecionando \"Sou mecânico\"", () => {
    const { email, senha } = conta("mecanico");
    cy.preencherLogin("mecanico", email, senha);

    cy.location("pathname", { timeout: 30_000 }).should("eq", "/mecanico");
    cy.contains("h1", "Painel do mecânico").should("be.visible");
    cy.contains("Mecânico").should("be.visible");
    cy.evidencia("CT02 painel do mecanico");
  });

  it("CT03 - [negativo] senha incorreta mostra erro e oferece \"Esqueci minha senha\"", () => {
    const { email } = conta("ciclista");
    cy.contains("a", "Esqueci minha senha").should("not.exist");
    cy.preencherLogin("ciclista", email, "senha-errada-123");

    cy.get('[role="alert"]').should("have.text", "E-mail ou senha incorretos.");
    cy.location("pathname").should("eq", "/");
    cy.contains("a", "Esqueci minha senha")
      .should("be.visible")
      .and("have.attr", "href", `/recuperar-senha?email=${encodeURIComponent(email)}`);
    cy.evidencia("CT03 senha incorreta");
  });

  it("CT04 - [negativo] e-mail não cadastrado é recusado com a mesma mensagem", () => {
    cy.preencherLogin("ciclista", `nao-existe-${Date.now()}@mailinator.com`, "qualquer123");
    cy.get('[role="alert"]').should("have.text", "E-mail ou senha incorretos.");
    cy.location("pathname").should("eq", "/");
  });

  it("CT05 - [negativo] campos vazios exibem validação sem chamar o servidor", () => {
    cy.contains("button", /^Entrar$/).click();
    cy.get("#email-error").should("have.text", "Informe um e-mail válido.");
    cy.get("#password-error").should("have.text", "Informe sua senha.");
    cy.get("#email").should("have.attr", "aria-invalid", "true").and("be.focused");
    cy.evidencia("CT05 campos obrigatorios");

    // O erro some assim que a pessoa corrige o campo.
    cy.get("#email").type("abc");
    cy.get("#email-error").should("not.exist");
  });

  it("CT06 - [negativo] e-mail com formato inválido", () => {
    cy.get("#email").type("ciclista.sem.arroba");
    cy.get("#password").type("teste123");
    cy.contains("button", /^Entrar$/).click();
    cy.get("#email-error").should("have.text", "Informe um e-mail válido.");
    cy.location("pathname").should("eq", "/");
  });

  it("CT07 - [negativo] conta de mecânico entrando como ciclista é orientada a trocar o perfil", () => {
    const { email, senha } = conta("mecanico");
    cy.preencherLogin("ciclista", email, senha);
    cy.get('[role="alert"]').should(
      "have.text",
      'Esta conta é de mecânico. Selecione "Sou mecânico" e entre de novo.',
    );
    cy.location("pathname").should("eq", "/");
    cy.evidencia("CT07 perfil errado");
  });

  it("CT08 - [negativo] conta de ciclista entrando como mecânico", () => {
    const { email, senha } = conta("ciclista");
    cy.preencherLogin("mecanico", email, senha);
    cy.get('[role="alert"]').should(
      "have.text",
      'Esta conta é de ciclista. Selecione "Sou ciclista" e entre de novo.',
    );
  });

  it("CT09 - [positivo] botão do olho mostra e oculta a senha", () => {
    cy.get("#password").type("segredo1").should("have.attr", "type", "password");
    cy.get('button[aria-label="Mostrar senha"]').click();
    cy.get("#password").should("have.attr", "type", "text").and("have.value", "segredo1");
    cy.get('button[aria-label="Ocultar senha"]').click();
    cy.get("#password").should("have.attr", "type", "password");
  });

  it("CT10 - [positivo] \"Sair\" encerra a sessão e protege a área logada", () => {
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("h1", "Sua bike deu problema no caminho?").should("be.visible");
    // "Sair" encerra todas as sessões da conta no servidor: descarta as guardadas antes de clicar,
    // senão os próximos testes reaproveitariam cookies já encerrados (ver BUG-02).
    cy.then(() => Cypress.session.clearAllSavedSessions());
    cy.get("header").contains("button", "Sair").filter(":visible").click();

    cy.location("pathname", { timeout: 30_000 }).should("eq", "/");
    cy.contains("h1", "Entrar").should("be.visible");
    cy.visitar("/ciclista");
    cy.location("pathname").should("eq", "/");
  });

  it("CT11 - [positivo] links de cadastro e documentos legais na tela de login", () => {
    cy.contains("a", "Cadastre-se").should("have.attr", "href", "/cadastro");
    cy.get('nav[aria-label="Informações legais"]').within(() => {
      cy.contains("a", "Termos de uso").should("have.attr", "href", "/termos");
      cy.contains("a", "Política de privacidade").should("have.attr", "href", "/privacidade");
    });
    cy.contains("a", "Cadastre-se").click();
    cy.location("pathname").should("eq", "/cadastro");
  });
});
