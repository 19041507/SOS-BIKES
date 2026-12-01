describe("Mecânico - painel e histórico", () => {
  beforeEach(() => {
    cy.entrar("mecanico");
  });

  it("CT46 - [positivo] alterna entre Disponível e Indisponível", () => {
    cy.visitar("/mecanico");
    cy.contains("h1", "Painel do mecânico").should("be.visible");
    cy.definirDisponibilidade(false);
    cy.contains('[role="status"]', "Indisponível").should("contain.text", "Ligue para aparecer na lista dos ciclistas.");
    cy.evidencia("CT46-1 mecanico indisponivel");

    cy.definirDisponibilidade(true);
    cy.contains('[role="status"]', "Disponível").should(
      "contain.text",
      "Os chamados aparecem aqui assim que um ciclista escolher você.",
    );
    cy.contains("Receba chamados com o app fechado").should("be.visible");
    cy.evidencia("CT46-2 mecanico disponivel");

    // A escolha fica salva no banco: continua igual depois de recarregar.
    cy.reload();
    cy.get('[role="switch"][aria-label="Disponível para chamados"]').should("have.attr", "aria-checked", "true");
  });

  it("CT47 - [positivo] painel sem chamado mostra o resumo do mecânico", () => {
    cy.visitar("/mecanico");
    ["Ganhos dos últimos 7 dias", "Tempo de atendimento", "Atendimentos recentes", "Últimas avaliações"].forEach(
      (titulo) => cy.contains("h2", titulo).should("be.visible"),
    );
    cy.contains("Valores líquidos, já sem a comissão de 10%.").should("be.visible");
  });

  it("CT48 - [positivo] histórico filtra por período e por concluídos", () => {
    cy.visitar("/mecanico/historico");
    cy.contains("h1", "Histórico").should("be.visible");
    cy.get('[aria-label="Carregando"]').should("not.exist");
    cy.get('[role="group"][aria-label="Período"]').within(() => {
      cy.contains("button", "30 dias").should("have.attr", "aria-pressed", "true");
      cy.contains("button", "Tudo").click().should("have.attr", "aria-pressed", "true");
    });
    ["Atendimentos", "Valor bruto", "Comissão (10%)", "Você recebeu"].forEach((rotulo) =>
      cy.contains("p", rotulo).should("be.visible"),
    );
    cy.evidencia("CT48-1 historico do mecanico");

    cy.contains("label", "Só concluídos").find("input").check();
    cy.get("main ul li").each(($item) => expect($item.text()).to.contain("Concluído"));
    cy.evidencia("CT48-2 historico so concluidos");
  });

  it("CT49 - [positivo] abre o detalhe de um atendimento concluído com comissão e líquido", () => {
    cy.visitar("/mecanico/historico");
    cy.contains("label", "Só concluídos").find("input").check();
    cy.get("main ul li a").first().click();
    cy.location("pathname").should("match", /^\/mecanico\/historico\/[0-9a-f-]{36}$/);
    cy.contains("h2", "Linha do tempo").should("be.visible");
    cy.contains("h2", "Valores").should("be.visible");
    cy.contains("dt", "Comissão (10%)").should("be.visible");
    cy.contains("dt", "Líquido").should("be.visible");
    cy.evidencia("CT49 detalhe do atendimento");
  });

  it("CT50 - [negativo] detalhe de chamado inexistente ou de outra conta", () => {
    cy.visitar("/mecanico/historico/00000000-0000-4000-8000-000000000000");
    cy.contains("h1", "Chamado não encontrado").should("be.visible");
    cy.contains("Ele não existe ou não pertence à sua conta.").should("be.visible");
    cy.evidencia("CT50 chamado nao encontrado");
  });

  it("CT51 - [positivo] menu do mecânico leva a Painel, Histórico e Meu perfil", () => {
    cy.visitar("/mecanico");
    cy.get('nav[aria-label="Principal"]').filter(":visible").first().within(() => {
      cy.contains("a", "Histórico").click();
    });
    cy.location("pathname").should("eq", "/mecanico/historico");
    cy.get('nav[aria-label="Principal"]').filter(":visible").first().within(() => {
      cy.contains("a", "Meu perfil").click();
    });
    cy.location("pathname").should("eq", "/mecanico/perfil");
    cy.contains("h1", "Meu perfil").should("be.visible");
    cy.contains("ESPAÇO DO MECÂNICO").should("be.visible");
  });
});
