import { dinheiro } from "../support/commands";

/**
 * Fluxo entre as duas contas: o teste alterna entre o ciclista e o mecânico com `cy.entrar`,
 * como se fossem dois aparelhos. O mecânico tem 60 s para responder a um chamado, então os
 * passos de cada lado ficam curtos.
 */
describe("Atendimento completo (ciclista + mecânico)", () => {
  let mecanico: string;
  let primeiro: string;

  before(() => {
    cy.prepararMecanico(true).then((nome) => {
      mecanico = nome;
      primeiro = nome.split(" ")[0];
    });
  });

  beforeEach(() => {
    cy.encerrarChamadoDoCiclista();
  });

  function pedirSocorro(defeito: string, detalhes: string) {
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("button", "Preciso de socorro").click();
    cy.contains("button", defeito).click();
    cy.get("#details").type(detalhes);
    cy.contains("button", "Continuar").click();
    // Com o ponto marcado, o mecânico recebe a posição (mapa, distância e rota).
    cy.contains("button", "Usar minha localização").click();
    cy.contains("button", "Atualizar minha localização", { timeout: 30_000 }).should("be.visible");
    cy.campo("Endereço ou ponto de referência").clear().type("Rua do Sossego, 100 - Boa Vista, Recife");
    cy.contains("button", "Buscar mecânicos disponíveis").click();
    cy.contains("li", mecanico).contains("button", "Solicitar").click();
    cy.contains("h1", `Aguardando ${primeiro}`, { timeout: 30_000 }).should("be.visible");
  }

  function abrirPainelDoMecanico() {
    cy.entrar("mecanico");
    cy.visitar("/mecanico");
    cy.get('[aria-label="Carregando chamados"]', { timeout: 30_000 }).should("not.exist");
  }

  it("CT42 - [positivo] do pedido à avaliação, com preço final diferente da estimativa", () => {
    pedirSocorro("Pneu furado", "Pneu traseiro furado, sem câmara reserva");
    cy.evidencia("CT42-01 ciclista aguardando resposta");

    // Mecânico recebe o chamado.
    abrirPainelDoMecanico();
    cy.contains("h2", "escolheu você").should("be.visible");
    cy.contains("dt", "Problema").next("dd").should("have.text", "Pneu furado");
    cy.contains("dt", "Onde").next("dd").should("contain.text", "Rua do Sossego, 100");
    cy.contains("dd", "Pneu traseiro furado, sem câmara reserva").should("be.visible");
    cy.contains("button", "Aceitar e enviar").should("be.disabled"); // negativo: sem preço e tempo
    cy.campo("Preço estimado (R$)").type("25,00");
    cy.campo("Tempo até chegar (min)").clear().type("10");
    cy.evidencia("CT42-02 mecanico recebe o chamado");
    cy.contains("button", "Aceitar e enviar").should("be.enabled").click();
    cy.contains("h2", "Estimativa enviada").should("be.visible");
    cy.contains(/R\$\s25,00 · chegada em 10 min/).should("be.visible");

    // Ciclista vê a proposta, conversa e confirma.
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("h1", `${primeiro} pode atender você`, { timeout: 30_000 }).should("be.visible");
    cy.contains("dt", "Preço estimado").next("dd").invoke("text").should("match", dinheiro("25,00"));
    cy.contains("dt", "Tempo de chegada").next("dd").should("have.text", "10 min");
    cy.evidencia("CT42-03 ciclista recebe a proposta");

    cy.contains("button", `Conversar com ${primeiro}`).click();
    cy.get("#mensagem").type("Estou na frente da farmácia.");
    cy.get('button[aria-label="Enviar mensagem"]').click();
    cy.contains("Estou na frente da farmácia.").should("be.visible");
    cy.evidencia("CT42-04 chat com o mecanico");
    cy.get('button[aria-label="Fechar conversa"]').click();

    cy.contains("button", "Confirmar atendimento").click();
    cy.contains("h1", `${primeiro} está a caminho`).should("be.visible");
    cy.get('ol[aria-label="Etapas do atendimento"] [aria-current="step"]').should("contain.text", "A caminho");
    cy.evidencia("CT42-05 mecanico a caminho");

    // Mecânico chega e conclui com valor diferente.
    abrirPainelDoMecanico();
    cy.contains("h2", "A caminho de").should("be.visible");
    cy.contains("a", "Abrir rota no Google Maps").should("have.attr", "href").and("include", "google.com/maps");
    cy.contains("button", "Cheguei ao local").click();
    cy.contains("h2", "Em atendimento").should("be.visible");
    cy.contains("button", "Concluir atendimento").click();
    cy.contains("h2", "Registre o valor final").should("be.visible");
    cy.campo("Valor final do serviço (R$)").clear().type("30,00");
    cy.campo("Motivo da variação").should("be.visible");
    cy.contains("button", "Concluir atendimento").should("be.disabled"); // negativo: falta o motivo
    cy.campo("Motivo da variação").type("Foi preciso trocar a câmara de ar.");
    cy.evidencia("CT42-06 mecanico registra valor final");
    cy.contains("button", "Concluir atendimento").should("be.enabled").click();

    cy.contains("h2", "Atendimento concluído").should("be.visible");
    cy.contains("dt", "Valor final do serviço").next("dd").invoke("text").should("match", dinheiro("30,00"));
    cy.contains("dt", "Comissão SOS Bikes (10%)").next("dd").invoke("text").should("match", dinheiro("3,00"));
    cy.contains("dt", "Você recebe").next("dd").invoke("text").should("match", dinheiro("27,00"));
    cy.evidencia("CT42-07 resumo do mecanico com comissao");

    // Ciclista avalia.
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("h1", "Assistência finalizada", { timeout: 30_000 }).should("be.visible");
    cy.contains("dt", "Valor final").next("dd").invoke("text").should("match", dinheiro("30,00"));
    cy.contains("Motivo informado pelo mecânico: Foi preciso trocar a câmara de ar.").should("be.visible");
    cy.contains("button", "Enviar avaliação").should("be.disabled"); // negativo: nota obrigatória
    cy.contains("Escolha de 1 a 5 estrelas para enviar.").should("be.visible");
    cy.get('button[aria-label="5 estrelas"]').click();
    cy.get('button[aria-label="1 estrela"]').should("have.attr", "aria-pressed", "true");
    cy.get("#comment").type("Atendimento rápido e educado. (teste automatizado)");
    cy.contains("button", /^R\$\s5$/).click().should("have.attr", "aria-pressed", "true");
    cy.evidencia("CT42-08 ciclista avalia o atendimento");
    cy.contains("button", "Enviar avaliação").should("be.enabled").click();

    cy.contains("Assistência finalizada. Obrigado pela avaliação!").should("be.visible");
    cy.contains("h1", "Sua bike deu problema no caminho?").should("be.visible");
    cy.evidencia("CT42-09 avaliacao enviada");
  });

  it("CT43 - [negativo] mecânico recusa e o ciclista volta para a lista", () => {
    pedirSocorro("Corrente partida", "Corrente saiu e quebrou um elo");

    abrirPainelDoMecanico();
    cy.contains("h2", "escolheu você").should("be.visible");
    cy.contains("button", "Recusar").click();
    cy.contains("escolheu você").should("not.exist");

    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    // Recarregando, o ciclista não tem chamado aberto: o pedido recusado não fica preso na tela.
    cy.contains("h1", "Sua bike deu problema no caminho?", { timeout: 30_000 }).should("be.visible");
    cy.visitar("/ciclista/chamados");
    cy.contains("button", "Cancelados").click();
    cy.contains("li", "Corrente partida").first().should("contain.text", "Recusado");
    cy.evidencia("CT43 chamado recusado no historico");
  });

  it("CT44 - [negativo] ciclista cancela com o mecânico a caminho (motivo obrigatório)", () => {
    pedirSocorro("Selim", "Selim solto");

    abrirPainelDoMecanico();
    cy.campo("Preço estimado (R$)").type("15");
    cy.campo("Tempo até chegar (min)").clear().type("5");
    cy.contains("button", "Aceitar e enviar").click();
    cy.contains("h2", "Estimativa enviada").should("be.visible");

    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("button", "Confirmar atendimento", { timeout: 30_000 }).click();
    cy.contains("h1", `${primeiro} está a caminho`).should("be.visible");

    cy.contains("button", "Cancelar chamado").click();
    cy.get("fieldset").within(() => {
      cy.contains("legend", "Cancelar chamado");
      cy.contains("button", "Cancelar chamado").should("be.disabled"); // sem motivo não cancela
      cy.contains("label", "Resolvi o problema sozinho").click();
    });
    cy.evidencia("CT44 cancelamento com motivo");
    cy.get("fieldset").contains("button", "Cancelar chamado").should("be.enabled").click();
    cy.contains("Chamado cancelado.").should("be.visible");
    cy.contains("h1", "Sua bike deu problema no caminho?").should("be.visible");

    cy.entrar("mecanico");
    cy.visitar("/mecanico/historico");
    cy.contains("li", "Selim").first().should("contain.text", "Cancelado");
  });

  it("CT45 - [negativo] mecânico com chamado em andamento é avisado antes de ficar indisponível", () => {
    pedirSocorro("Freios", "Freio dianteiro sem pressão");

    abrirPainelDoMecanico();
    cy.campo("Preço estimado (R$)").type("40");
    cy.campo("Tempo até chegar (min)").clear().type("15");
    cy.contains("button", "Aceitar e enviar").click();
    cy.contains("h2", "Estimativa enviada").should("be.visible");

    cy.get('[role="switch"][aria-label="Disponível para chamados"]').click();
    cy.get('[role="alertdialog"][aria-label="Ficar indisponível"]')
      .should("be.visible")
      .and("contain.text", "Você tem um chamado em andamento.");
    cy.evidencia("CT45 aviso ao ficar indisponivel com chamado");
    cy.contains("button", "Continuar disponível").click();
    cy.get('[role="switch"][aria-label="Disponível para chamados"]').should("have.attr", "aria-checked", "true");

    // Ciclista desiste ("Escolher outro mecânico") e o mecânico é avisado do cancelamento.
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("button", "Escolher outro mecânico", { timeout: 30_000 }).click();
    cy.contains("h1, h2", "Escolha um mecânico").should("be.visible");
  });

  after(() => {
    cy.encerrarChamadoDoCiclista();
  });
});
