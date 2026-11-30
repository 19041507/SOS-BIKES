describe("Ciclista - meus chamados, favoritos e perfil público do mecânico", () => {
  let mecanico: string;

  before(() => {
    cy.prepararMecanico(true).then((nome) => {
      mecanico = nome;
    });
    cy.encerrarChamadoDoCiclista();
  });

  beforeEach(() => {
    cy.entrar("ciclista");
  });

  context("Meus chamados", () => {
    beforeEach(() => {
      cy.visitar("/ciclista/chamados");
      cy.contains("h1", "Meus chamados").should("be.visible");
      cy.get('[aria-label="Carregando"]').should("not.exist");
    });

    it("CT61 - [positivo] filtros mostram só os chamados de cada situação", () => {
      cy.evidencia("CT61-1 meus chamados");
      cy.get('[role="group"][aria-label="Filtrar chamados"]').within(() => {
        cy.contains("button", "Todos").should("have.attr", "aria-pressed", "true");
        cy.contains("button", "Concluídos").click().should("have.attr", "aria-pressed", "true");
      });
      cy.get("main ul li").should("have.length.at.least", 1).each(($item) => {
        expect($item.text()).to.contain("Concluído");
      });
      cy.evidencia("CT61-2 filtro concluidos");
      cy.contains("button", "Cancelados").click();
      cy.get("main ul li").each(($item) => {
        expect($item.text()).to.match(/Cancelado|Recusado|Expirado/);
      });
    });

    it("CT62 - [positivo] detalhe de um chamado concluído", () => {
      cy.contains("button", "Concluídos").click();
      cy.get("main ul li a").first().click();
      cy.location("pathname").should("match", /^\/ciclista\/chamados\/[0-9a-f-]{36}$/);
      cy.contains("h2", "Linha do tempo").should("be.visible");
      cy.contains("h2", "Mecânico").should("be.visible");
      cy.contains("h2", "Valores").should("be.visible");
      cy.contains("h2", "Sua avaliação do mecânico").should("be.visible");
      cy.evidencia("CT62 detalhe do chamado");
      cy.contains("a", "Meus chamados").click();
      cy.location("pathname").should("eq", "/ciclista/chamados");
    });

    it("CT63 - [negativo] chamado que não existe", () => {
      cy.visitar("/ciclista/chamados/00000000-0000-4000-8000-000000000000");
      cy.contains("h1", "Chamado não encontrado").should("be.visible");
      cy.evidencia("CT63 chamado inexistente");
    });
  });

  context("Favoritos", () => {
    const botaoSalvar = () => cy.get(`button[aria-label$="${mecanico} nos favoritos"], button[aria-label$="${mecanico} dos favoritos"]`).first();

    function garantirFavorito(salvo: boolean) {
      botaoSalvar().should("be.enabled").then(($b) => {
        if (($b.attr("aria-pressed") === "true") !== salvo) cy.wrap($b).click();
      });
      botaoSalvar().should("have.attr", "aria-pressed", String(salvo));
    }

    it("CT64 - [positivo] salva o mecânico na lista e chama novamente pelos favoritos", () => {
      cy.visitar("/ciclista");
      cy.irParaListaDeMecanicos("Pneu furado");
      garantirFavorito(false);
      garantirFavorito(true);
      botaoSalvar().should("contain.text", "Salvo nos favoritos");
      cy.evidencia("CT64-1 mecanico salvo nos favoritos");

      cy.visitar("/ciclista/favoritos");
      cy.contains("h1", "Mecânicos favoritos").should("be.visible");
      cy.contains("li", mecanico).within(() => {
        cy.contains("Disponível agora");
        cy.contains("a", "Chamar novamente").click();
      });
      cy.location("search").should("match", /^\?mecanico=[0-9a-f-]{36}$/);
      cy.contains("Novo pedido para o mecânico escolhido.").should("be.visible");
      cy.contains("Etapa 1 de 3").should("be.visible");
      cy.evidencia("CT64-2 chamar novamente pelo favorito");
    });

    it("CT65 - [negativo] removido dos favoritos, o mecânico some da lista", () => {
      cy.visitar("/ciclista/favoritos");
      cy.get('[aria-label="Carregando favoritos"]').should("not.exist");
      cy.contains("li", mecanico).within(() => {
        cy.contains("button", "Salvo nos favoritos").click();
      });
      cy.contains("h2", mecanico).should("not.exist");
      cy.evidencia("CT65 favorito removido");

      // Restaura o favorito para não mudar o estado da conta de demonstração.
      cy.visitar("/ciclista");
      cy.irParaListaDeMecanicos("Pneu furado");
      garantirFavorito(true);
    });
  });

  context("Perfil público do mecânico", () => {
    it("CT66 - [positivo] ciclista abre o perfil pelo painel e vê \"Solicitar atendimento\"", () => {
      cy.visitar("/ciclista");
      cy.contains("li", mecanico).contains("a", "Ver perfil").click();
      cy.location("pathname").should("match", /^\/mecanicos\/[0-9a-f-]{36}$/);
      cy.contains("h1", mecanico).should("be.visible");
      cy.contains("Perfil do mecânico").should("be.visible");
      cy.contains("h2", "Especialidades").should("be.visible");
      cy.contains("h2", "Avaliações dos clientes").should("be.visible");
      cy.contains("Solicitar atendimento").should("be.visible");
      cy.evidencia("CT66 perfil publico do mecanico");
    });

    it("CT67 - [negativo] o próprio mecânico vê o perfil público sem o botão de solicitar", () => {
      cy.visitar("/ciclista");
      cy.contains("li", mecanico)
        .contains("a", "Ver perfil")
        .invoke("attr", "href")
        .then((href) => {
          cy.entrar("mecanico");
          cy.visitar(String(href));
          cy.contains("h1", mecanico).should("be.visible");
          cy.contains("Solicitar atendimento").should("not.exist");
          cy.evidencia("CT67 mecanico ve o proprio perfil sem solicitar");
        });
    });
  });
});
