import { conta } from "../support/commands";

/** Formulário "Trocar senha" de Meu perfil. */
function trocarSenha(atual: string, nova: string, confirmacao = nova) {
  cy.contains("legend", "Trocar senha")
    .parent()
    .within(() => {
      if (atual) cy.campo("Senha atual").clear().type(atual, { log: false });
      if (nova) cy.campo("Nova senha").clear().type(nova, { log: false });
      if (confirmacao) cy.campo("Confirmar senha").clear().type(confirmacao, { log: false });
      cy.contains("button", "Trocar senha").click();
    });
}

describe("Meu perfil", () => {
  beforeEach(() => {
    cy.entrar("ciclista");
  });

  context("Senha", () => {
    beforeEach(() => {
      cy.visitar("/ciclista/perfil");
      cy.contains("h2", "Senha").should("be.visible");
    });

    it("CT52 - [negativo] campos vazios e confirmação diferente", () => {
      trocarSenha("", "", "");
      cy.contains("Informe sua senha atual.").should("be.visible");
      cy.contains("A senha precisa ter pelo menos 6 caracteres.").should("be.visible");

      trocarSenha("qualquer", "nova-senha-1", "nova-senha-2");
      cy.contains("As senhas não são iguais.").should("be.visible");
      cy.evidencia("CT52 validacao da troca de senha");
    });

    it("CT53 - [negativo] senha atual incorreta não troca a senha", () => {
      trocarSenha("senha-errada-999", "nova-senha-qa");
      cy.contains('[role="alert"]', "Senha atual incorreta.").should("be.visible");
      cy.evidencia("CT53 senha atual incorreta");
    });

    it("CT54 - [positivo] troca a senha e volta para a original", () => {
      const { senha } = conta("ciclista");
      const temporaria = `${senha}-qa`;

      trocarSenha(senha, temporaria);
      cy.contains("Senha alterada.").should("be.visible");
      cy.evidencia("CT54 senha alterada");

      // Desfaz em seguida para a conta de teste continuar com a senha configurada.
      cy.contains("Senha alterada.").should("not.exist");
      trocarSenha(temporaria, senha);
      cy.contains("Senha alterada.").should("be.visible");
    });
  });

  context("Dados pessoais", () => {
    beforeEach(() => {
      cy.visitar("/ciclista/perfil?secao=dados");
      cy.contains("h1", "Meu perfil").should("be.visible");
      cy.contains("ESPAÇO DO CICLISTA").should("be.visible");
      cy.get("#nome").should("not.have.value", "");
    });

    it("CT55 - [negativo] nome curto e WhatsApp vazio não são salvos", () => {
      cy.get("#nome").invoke("val").then((nomeOriginal) => {
        cy.get("#nome").clear().type("A");
        cy.get("#telefone").clear();
        cy.contains("button", "Salvar alterações").click();
        cy.get("#nome-erro").should("have.text", "Informe seu nome.");
        cy.get("#telefone-erro").should("have.text", "Informe o WhatsApp com DDD.");
        cy.evidencia("CT55 dados pessoais invalidos");
        cy.reload();
        cy.get("#nome").should("have.value", nomeOriginal);
      });
    });

    it("CT56 - [positivo] salva nome e WhatsApp", () => {
      cy.get("#nome").invoke("val").then((nome) => {
        cy.get("#telefone").invoke("val").then((telefone) => {
          cy.get("#telefone").clear().type(String(telefone || "81999990000"));
          cy.get("#nome").clear().type(String(nome));
          cy.contains("button", "Salvar alterações").click();
          cy.contains("Perfil atualizado.").should("be.visible");
          cy.evidencia("CT56 perfil atualizado");
        });
      });
    });

    it("CT57 - [negativo] idade fora do intervalo e CPF inválido", () => {
      cy.campo("Idade (opcional e privada)").clear().type("150");
      cy.campo("Idade (opcional e privada)").parents("form").contains("button", /^Salvar$/).click();
      cy.contains('[role="alert"]', "A idade deve ser entre 1 e 120.").should("be.visible");
      cy.evidencia("CT57-1 idade invalida");

      cy.campo("Idade (opcional e privada)").clear();
      cy.campo("CPF (opcional e privado)").clear().type("11111111111").should("have.value", "111.111.111-11");
      cy.campo("CPF (opcional e privado)").parents("form").contains("button", /^Salvar$/).click();
      cy.contains('[role="alert"]', "Informe um CPF válido.").should("be.visible");
      cy.evidencia("CT57-2 cpf invalido");
    });
  });

  context("Minhas bicicletas", () => {
    beforeEach(() => {
      cy.visitar("/ciclista/perfil?secao=bicicletas");
      cy.contains("h2", "Minhas bicicletas").should("be.visible");
      cy.contains("Carregando…").should("not.exist");
    });

    it("CT58 - [negativo] não adiciona bicicleta sem o modelo", () => {
      cy.contains("section", "Adicionar bicicleta").within(() => {
        cy.contains("button", /^Salvar$/).click();
        cy.contains('[role="alert"]', "Preencha o campo Modelo da bicicleta.").should("be.visible");
      });
      cy.evidencia("CT58 bicicleta sem modelo");
    });

    it("CT59 - [positivo] adiciona e remove uma bicicleta", () => {
      const modelo = `Caloi QA ${Date.now()}`;
      cy.contains("section", "Adicionar bicicleta").within(() => {
        cy.campo("Modelo da bicicleta").type(modelo);
        cy.campo("Apelido (opcional)").type("Azulona");
        cy.campo("Cor (opcional)").type("Azul");
        cy.contains("button", /^Salvar$/).click();
      });
      cy.contains("Dados salvos.").should("be.visible");
      cy.contains("h3", `${modelo} · Azulona`).should("be.visible");
      cy.evidencia("CT59-1 bicicleta adicionada");

      cy.contains("h3", modelo).parent().within(() => {
        cy.contains("button", "Remover bicicleta").click();
        cy.get('[role="alertdialog"]').should("contain.text", `Remover a bicicleta ${modelo}?`);
        cy.get('[role="alertdialog"]').contains("button", "Remover bicicleta").click();
      });
      cy.contains("Bicicleta removida.").should("be.visible");
      cy.contains("h3", modelo).should("not.exist");
    });
  });

  it("CT60 - [positivo] seções do perfil do ciclista", () => {
    cy.visitar("/ciclista/perfil");
    cy.get('nav[aria-label="Seções de Meu perfil"] a').should("have.length.at.least", 8);
    cy.get('nav[aria-label="Seções de Meu perfil"]').contains("a", "Locais").click();
    cy.location("search").should("eq", "?secao=locais");
    cy.contains("h2", "Locais").should("be.visible");
    cy.get('nav[aria-label="Seções de Meu perfil"]').contains("a", "Acessibilidade").click();
    cy.contains("h2", "Acessibilidade").should("be.visible");
    cy.evidencia("CT60 secoes do perfil");
  });
});
