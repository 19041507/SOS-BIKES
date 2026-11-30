describe("Controle de acesso e páginas públicas", () => {
  context("sem login", () => {
    ["/ciclista", "/ciclista/chamados", "/ciclista/perfil", "/mecanico", "/mecanico/historico"].forEach((rota) => {
      it(`CT27 - [negativo] ${rota} sem login volta para o login`, () => {
        cy.visitar(rota);
        cy.location("pathname").should("eq", "/");
        cy.contains("h1", "Entrar").should("be.visible");
      });
    });

    it("CT28 - [positivo] Termos de Uso e Política de Privacidade abrem sem login", () => {
      cy.visitar("/termos");
      cy.title().should("eq", "Termos de uso · SOS Bikes");
      cy.get("h1").should("be.visible");
      cy.evidencia("CT28-1 termos de uso");
      cy.visitar("/privacidade");
      cy.title().should("eq", "Política de privacidade · SOS Bikes");
      cy.get("h1").should("be.visible");
      cy.evidencia("CT28-2 politica de privacidade");
    });

    it("CT29 - [negativo] endereço inexistente mostra a página 404", () => {
      cy.request({ url: "/pagina-que-nao-existe", failOnStatusCode: false }).its("status").should("eq", 404);
      cy.visit("/pagina-que-nao-existe", { failOnStatusCode: false });
      cy.contains("h1", "Não encontramos essa página").should("be.visible");
      cy.contains("404").should("be.visible");
      cy.evidencia("CT29 pagina 404");
      cy.contains("a", "Voltar para o início").click();
      cy.location("pathname").should("eq", "/");
    });
  });

  context("ciclista logado", () => {
    beforeEach(() => cy.entrar("ciclista"));

    it("CT30 - [negativo] ciclista não abre o painel do mecânico", () => {
      cy.visitar("/mecanico");
      cy.location("pathname").should("eq", "/ciclista");
    });

    it("CT31 - [positivo] quem já está logado e abre o login vai direto para a própria área", () => {
      cy.visitar("/");
      cy.location("pathname").should("eq", "/ciclista");
      cy.visitar("/cadastro");
      cy.location("pathname").should("eq", "/ciclista");
    });

    it("CT32 - [negativo] perfil público com id inválido mostra 404", () => {
      cy.visit("/mecanicos/id-invalido", { failOnStatusCode: false });
      cy.contains("Não encontramos essa página").should("be.visible");
      cy.visit("/mecanicos/00000000-0000-4000-8000-000000000000", { failOnStatusCode: false });
      cy.contains("Não encontramos essa página").should("be.visible");
    });
  });

  context("mecânico logado", () => {
    beforeEach(() => cy.entrar("mecanico"));

    it("CT33 - [negativo] mecânico não abre a área do ciclista", () => {
      cy.visitar("/ciclista");
      cy.location("pathname").should("eq", "/mecanico");
      cy.visitar("/ciclista/chamados");
      cy.location("pathname").should("eq", "/mecanico");
    });
  });
});
