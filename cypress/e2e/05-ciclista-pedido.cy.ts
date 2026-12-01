/** Lista de mecânicos da etapa 3: cada mecânico é um <li> com o botão "Solicitar". */
const cartaoDoMecanico = (nome: string) => cy.contains("li", nome);

describe("Ciclista - pedido de socorro", () => {
  let mecanico: string;

  before(() => {
    cy.prepararMecanico(true).then((nome) => {
      mecanico = nome;
    });
    cy.encerrarChamadoDoCiclista();
  });

  beforeEach(() => {
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.contains("h1", "Sua bike deu problema no caminho?").should("be.visible");
  });

  it("CT34 - [positivo] painel inicial mostra os atalhos e os mecânicos disponíveis", () => {
    ["Pneu furado", "Corrente partida", "Freios", "Rodas", "Selim"].forEach((defeito) =>
      cy.contains("button", defeito).should("be.visible"),
    );
    cy.contains("h2", "Mecânicos disponíveis agora")
      .parents("section, div")
      .first()
      .parent()
      .should("contain.text", mecanico);
    cy.contains("a", "Ver meus mecânicos favoritos").should("have.attr", "href", "/ciclista/favoritos");
    cy.contains("h2", "Seu último atendimento").should("be.visible");
    cy.contains("h2", "Este mês").should("be.visible");
    cy.evidencia("CT34 painel inicial do ciclista");
  });

  it("CT35 - [positivo] primeira visita explica a localização e respeita \"Agora não\"", () => {
    cy.clearLocalStorage();
    cy.visitar("/ciclista", { perguntarLocalizacao: true });
    cy.get('[role="dialog"]')
      .should("be.visible")
      .and("contain.text", "Ative a localização para encontrar mecânicos perto de você");
    cy.evidencia("CT35 pedido de localizacao");
    cy.contains('[role="dialog"] button', "Agora não").click();
    cy.get('[role="dialog"]').should("not.exist");

    // A escolha fica salva no aparelho: não pergunta de novo.
    cy.reload();
    cy.contains("h1", "Sua bike deu problema no caminho?").should("be.visible");
    cy.get('[role="dialog"]').should("not.exist");
  });

  it("CT36 - [negativo] etapa 1 não avança sem escolher o defeito", () => {
    cy.contains("button", "Preciso de socorro").click();
    cy.contains("Etapa 1 de 3").should("be.visible");
    cy.contains("button", "Continuar").should("be.disabled");
    cy.evidencia("CT36 continuar desabilitado sem defeito");

    cy.contains("button", "Freios").click().should("have.attr", "aria-pressed", "true");
    cy.contains("button", "Continuar").should("be.enabled");
  });

  it("CT37 - [negativo] etapa 2 exige um endereço com rua e bairro", () => {
    cy.contains("button", "Preciso de socorro").click();
    cy.contains("button", "Corrente partida").click();
    cy.contains("button", "Continuar").click();
    cy.contains("Etapa 2 de 3").should("be.visible");

    cy.campo("Endereço ou ponto de referência").clear().type("Rua");
    cy.contains("button", "Buscar mecânicos disponíveis").click();
    cy.get("#address-error").should("have.text", "Informe a rua e o bairro onde você está.");
    cy.get("#address").should("have.attr", "aria-invalid", "true");
    cy.contains("Escolha um mecânico").should("not.exist");
    cy.evidencia("CT37 endereco invalido");
  });

  it("CT38 - [positivo] atalho pelo defeito pula para o endereço e \"Voltar\" mantém a escolha", () => {
    cy.contains("button", "Rodas").click();
    cy.contains("Etapa 2 de 3").should("be.visible");
    cy.contains("Problema informado:").find("strong").should("have.text", "Rodas");

    cy.get('button[aria-label="Voltar"]').click();
    cy.contains("Etapa 1 de 3").should("be.visible");
    cy.contains("button", "Rodas").should("have.attr", "aria-pressed", "true");
    cy.get("#details").type("Raio quebrado na roda traseira").should("have.value", "Raio quebrado na roda traseira");
  });

  it("CT39 - [positivo] \"Usar minha localização\" marca o ponto no mapa", () => {
    cy.contains("button", "Selim").click();
    cy.contains("button", "Usar minha localização").click();
    cy.contains("button", "Atualizar minha localização", { timeout: 30_000 }).should("be.visible");
    cy.contains("Arraste o ponto azul no mapa").should("be.visible");
  });

  it("CT40 - [positivo] envia o pedido a um mecânico e cancela antes da resposta", () => {
    cy.irParaListaDeMecanicos("Pneu furado");
    cartaoDoMecanico(mecanico).within(() => {
      cy.contains("a", "Ver perfil").should("have.attr", "href").and("match", /^\/mecanicos\/[0-9a-f-]{36}$/);
    });
    cy.evidencia("CT40-1 lista de mecanicos");
    cartaoDoMecanico(mecanico).contains("button", "Solicitar").click();

    const primeiro = mecanico.split(" ")[0];
    cy.contains("h1", `Aguardando ${primeiro}`, { timeout: 30_000 }).should("be.visible");
    cy.contains(`Seu chamado foi enviado. ${primeiro} vai aceitar`).should("be.visible");
    cy.contains("Se não houver resposta em 1 minuto, você volta para a lista.").should("be.visible");
    cy.evidencia("CT40-2 aguardando o mecanico");

    cy.contains("button", "Cancelar solicitação").click();
    cy.contains("h1, h2", "Escolha um mecânico").should("be.visible");
  });

  it("CT41 - [negativo] mecânico indisponível não aparece para o ciclista", () => {
    cy.prepararMecanico(false);
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.irParaListaDeMecanicos("Freios");
    cy.contains(mecanico).should("not.exist");
    cy.evidencia("CT41 mecanico indisponivel fora da lista");

    // Volta o mecânico para disponível e a lista atualiza.
    cy.prepararMecanico(true);
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.irParaListaDeMecanicos("Freios");
    cartaoDoMecanico(mecanico).should("be.visible");
  });

  after(() => {
    cy.encerrarChamadoDoCiclista();
  });
});
