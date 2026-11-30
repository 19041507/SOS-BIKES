import { conta } from "../support/commands";

/** Caixa descartável pública: o e-mail de confirmação não volta como devolvido (bounce). */
const emailNovo = (perfil: string) => `sosbikes-qa-${perfil}-${Date.now()}@mailinator.com`;

describe("Cadastro", () => {
  beforeEach(() => {
    cy.visitar("/cadastro");
    cy.contains("button", "Criar conta").should("be.visible");
  });

  it("CT12 - [positivo] cria conta de ciclista e pede a confirmação do e-mail", () => {
    const email = emailNovo("ciclista");
    cy.campo("Nome completo").type("Teste Automatizado Ciclista");
    cy.campo("WhatsApp").type("81999990000").should("have.value", "(81) 99999-0000");
    cy.campo("E-mail").type(email);
    cy.campo("Senha").type("senhaQa123");
    cy.get('input[type="checkbox"]').check();
    cy.evidencia("CT12-1 cadastro preenchido");
    cy.contains("button", "Criar conta").click();

    cy.get('[role="status"]', { timeout: 30_000 }).within(() => {
      cy.contains("h2", "Confirme seu e-mail");
      cy.contains("strong", email);
      cy.contains("a", "Voltar para o login").should("have.attr", "href", "/");
    });
    cy.evidencia("CT12-2 confirme seu e-mail");
  });

  it("CT13 - [positivo] cadastro de mecânico mostra o campo Oficina (opcional)", () => {
    cy.get("#oficina").should("not.exist");
    cy.contains("label", "Sou mecânico").click();
    cy.campo(/^\s*Oficina/).should("be.visible");
    cy.contains("Deixe em branco se você atende como autônomo.").should("be.visible");
    cy.contains("label", "Sou ciclista").click();
    cy.get("#oficina").should("not.exist");
  });

  it("CT14 - [negativo] envio vazio aponta todos os campos obrigatórios", () => {
    cy.contains("button", "Criar conta").click();
    cy.get("#nome-erro").should("have.text", "Informe seu nome.");
    cy.get("#telefone-erro").should("have.text", "Informe o WhatsApp com DDD.");
    cy.get("#email-erro").should("have.text", "Informe um e-mail válido.");
    cy.get("#senha-erro").should("have.text", "A senha precisa ter pelo menos 6 caracteres.");
    cy.get("#termos-erro").should("have.text", "Aceite os termos de uso para criar sua conta.");
    cy.get("#nome").should("be.focused");
    cy.evidencia("CT14 cadastro vazio");
  });

  it("CT15 - [negativo] não cria a conta sem aceitar os Termos de Uso", () => {
    cy.campo("Nome completo").type("Pessoa Sem Aceite");
    cy.campo("WhatsApp").type("81988887777");
    cy.campo("E-mail").type(emailNovo("sem-aceite"));
    cy.campo("Senha").type("senhaQa123");
    cy.contains("button", "Criar conta").click();

    cy.get("#termos-erro").should("have.text", "Aceite os termos de uso para criar sua conta.");
    cy.contains("Confirme seu e-mail").should("not.exist");
    cy.evidencia("CT15 sem aceite dos termos");
  });

  it("CT16 - [negativo] senha curta, telefone sem DDD e e-mail inválido", () => {
    cy.campo("Nome completo").type("Jo");
    cy.campo("WhatsApp").type("9999");
    cy.campo("E-mail").type("email@invalido");
    cy.campo("Senha").type("12345");
    cy.get('input[type="checkbox"]').check();
    cy.contains("button", "Criar conta").click();

    cy.get("#nome-erro").should("have.text", "Informe seu nome.");
    cy.get("#telefone-erro").should("have.text", "Informe o WhatsApp com DDD.");
    cy.get("#email-erro").should("have.text", "Informe um e-mail válido.");
    cy.get("#senha-erro").should("have.text", "A senha precisa ter pelo menos 6 caracteres.");
  });

  it("CT17 - [negativo] e-mail que já tem conta é recusado", () => {
    cy.campo("Nome completo").type("Conta Repetida");
    cy.campo("WhatsApp").type("81977776666");
    cy.campo("E-mail").type(conta("ciclista").email);
    cy.campo("Senha").type("senhaQa123");
    cy.get('input[type="checkbox"]').check();
    cy.contains("button", "Criar conta").click();

    cy.get("#email-erro", { timeout: 30_000 }).should("have.text", "Já existe uma conta com este e-mail.");
    cy.evidencia("CT17 e-mail ja cadastrado");
  });

  it("CT18 - [positivo] o erro some ao corrigir o campo e a senha pode ser exibida", () => {
    cy.contains("button", "Criar conta").click();
    cy.get("#nome-erro").should("exist");
    cy.campo("Nome completo").type("Maria");
    cy.get("#nome-erro").should("not.exist");

    cy.campo("Senha").type("abcdef").should("have.attr", "type", "password");
    cy.get('button[aria-label="Mostrar senha"]').click();
    cy.get("#senha").should("have.attr", "type", "text");
  });

  it("CT19 - [positivo] link \"Entrar\" volta ao login e termos abrem em nova aba", () => {
    cy.contains("a", "Termos de Uso").should("have.attr", "target", "_blank").and("have.attr", "href", "/termos");
    cy.contains("a", "Política de Privacidade").should("have.attr", "href", "/privacidade");
    cy.contains("a", /^Entrar$/).click();
    cy.location("pathname").should("eq", "/");
  });
});
