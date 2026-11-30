/// <reference types="cypress" />

export type Perfil = "ciclista" | "mecanico";

type Conta = { email: string; senha: string };

/** Marca, no aparelho, que a tela "Ative a localização" já foi vista (mesma chave do app). */
const LOCALIZACAO_PERGUNTADA = "sos-bikes:localizacao-perguntada";

export function conta(perfil: Perfil): Conta {
  const dados = Cypress.env(perfil) as Conta | undefined;
  if (!dados?.email || !dados?.senha) {
    throw new Error(
      `Conta de ${perfil} não configurada. Copie cypress.env.example.json para cypress.env.json e preencha.`,
    );
  }
  return dados;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Abre uma página do site já com a pergunta de localização respondida. */
      visitar(caminho: string, opcoes?: { perguntarLocalizacao?: boolean }): Chainable<AUTWindow>;
      /** Preenche e envia o formulário de login (sem guardar sessão). */
      preencherLogin(perfil: Perfil, email: string, senha: string): Chainable<void>;
      /** Entra com a conta de teste do perfil e guarda a sessão entre os testes. */
      entrar(perfil: Perfil): Chainable<void>;
      /** Campo de formulário pelo texto exato do rótulo (<label for>). */
      campo(rotulo: string | RegExp): Chainable<JQuery<HTMLElement>>;
      /** Print de evidência com a barra de endereço do site visível. */
      evidencia(nome: string): Chainable<void>;
      /** Deixa a conta do ciclista sem chamado aberto (cancela ou avalia o que sobrou). */
      encerrarChamadoDoCiclista(): Chainable<void>;
      /** Liga ou desliga a disponibilidade do mecânico logado. */
      definirDisponibilidade(disponivel: boolean): Chainable<void>;
      /** Entra como mecânico, deixa-o disponível (ou não) e devolve o nome completo dele. */
      prepararMecanico(disponivel?: boolean): Chainable<string>;
      /** Ciclista: escolhe o defeito, informa o endereço e chega à lista de mecânicos. */
      irParaListaDeMecanicos(defeito?: string, endereco?: string): Chainable<void>;
    }
  }
}

/** Marco Zero, Recife: posição fixa para os testes não dependerem do GPS da máquina. */
export const POSICAO_DE_TESTE = { latitude: -8.0631, longitude: -34.8711 };

/**
 * GPS simulado: a permissão aparece como "ainda não perguntada" (prompt) só quando o teste
 * quer ver a tela de localização; nos demais, como negada, e o endereço é digitado.
 * Pedidos explícitos (mecânico ficando disponível, "Usar minha localização") recebem a posição fixa.
 */
function simularGps(win: Cypress.AUTWindow, permissao: PermissionState) {
  const posicao = {
    coords: { ...POSICAO_DE_TESTE, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
    timestamp: Date.now(),
  };
  const consulta = win.navigator.permissions.query.bind(win.navigator.permissions);
  cy.stub(win.navigator.permissions, "query").callsFake((descritor: PermissionDescriptor) =>
    descritor.name === "geolocation" ? Promise.resolve({ state: permissao } as PermissionStatus) : consulta(descritor),
  );
  cy.stub(win.navigator.geolocation, "getCurrentPosition").callsFake((sucesso: PositionCallback) =>
    setTimeout(() => sucesso(posicao as GeolocationPosition), 50),
  );
  cy.stub(win.navigator.geolocation, "watchPosition").callsFake((sucesso: PositionCallback) => {
    setTimeout(() => sucesso(posicao as GeolocationPosition), 50);
    return 1;
  });
  cy.stub(win.navigator.geolocation, "clearWatch");
}

Cypress.Commands.add("visitar", (caminho, opcoes = {}) => {
  return cy.visit(caminho, {
    onBeforeLoad(win) {
      if (!opcoes.perguntarLocalizacao) win.localStorage.setItem(LOCALIZACAO_PERGUNTADA, "1");
      simularGps(win, opcoes.perguntarLocalizacao ? "prompt" : "denied");
    },
  });
});

Cypress.Commands.add("preencherLogin", (perfil, email, senha) => {
  cy.contains("label", perfil === "mecanico" ? "Sou mecânico" : "Sou ciclista").click();
  if (email) cy.get("#email").clear().type(email);
  if (senha) cy.get("#password").clear().type(senha, { log: false });
  cy.contains("button", /^Entrar$/).click();
});

Cypress.Commands.add("entrar", (perfil) => {
  const { email, senha } = conta(perfil);
  cy.session(
    [perfil, email],
    () => {
      cy.visitar("/");
      cy.preencherLogin(perfil, email, senha);
      cy.location("pathname", { timeout: 30_000 }).should("eq", `/${perfil}`);
    },
    {
      cacheAcrossSpecs: true,
      validate() {
        // Sem sessão válida, o proxy redireciona a área logada para o login.
        cy.request({ url: `/${perfil}`, followRedirect: false }).its("status").should("eq", 200);
      },
    },
  );
});

Cypress.Commands.add("campo", (rotulo) => {
  const texto = typeof rotulo === "string" ? new RegExp(`^\\s*${Cypress._.escapeRegExp(rotulo)}\\s*$`) : rotulo;
  return cy
    .contains("label", texto)
    .invoke("attr", "for")
    .then((id) => cy.get(`[id="${id}"]`));
});

Cypress.Commands.add("evidencia", (nome) => {
  // "runner" inclui a barra de endereço do Cypress, que mostra a URL da página testada.
  cy.screenshot(nome, { capture: "runner", overwrite: true });
});

Cypress.Commands.add("encerrarChamadoDoCiclista", () => {
  cy.entrar("ciclista");
  cy.visitar("/ciclista");
  // Espera o app descobrir se há chamado aberto: some o "Carregando chamado" ou aparece o painel inicial.
  cy.get('[aria-label="Carregando chamado"]', { timeout: 30_000 }).should("not.exist");
  cy.get("main", { timeout: 30_000 }).should("be.visible");
  cy.wait(1500);
  cy.get("body").then(($body) => {
    const botao = (texto: string) => $body.find("button").filter((_, b) => b.innerText.trim() === texto);
    if (botao("Cancelar solicitação").length) {
      cy.contains("button", "Cancelar solicitação").click();
      cy.contains("h1, h2", "Escolha um mecânico").should("be.visible");
    } else if (botao("Escolher outro mecânico").length) {
      cy.contains("button", "Escolher outro mecânico").click();
      cy.contains("h1, h2", "Escolha um mecânico").should("be.visible");
    } else if (botao("Cancelar chamado").length) {
      cy.contains("button", "Cancelar chamado").click();
      cy.contains("label", "Outro motivo").click();
      cy.get("fieldset").contains("button", "Cancelar chamado").click();
      cy.contains("Chamado cancelado.").should("be.visible");
    } else if (botao("Enviar avaliação").length) {
      cy.get('button[aria-label="5 estrelas"]').click();
      cy.contains("button", "Enviar avaliação").click();
      cy.contains("Obrigado pela avaliação").should("be.visible");
    }
  });
});

Cypress.Commands.add("definirDisponibilidade", (disponivel) => {
  cy.get('[role="switch"][aria-label="Disponível para chamados"]', { timeout: 30_000 })
    .should("be.enabled")
    .then(($chave) => {
      if (($chave.attr("aria-checked") === "true") !== disponivel) cy.wrap($chave).click();
    });
  cy.get('[role="switch"][aria-label="Disponível para chamados"]').should(
    "have.attr",
    "aria-checked",
    String(disponivel),
  );
  cy.get('[role="switch"][aria-label="Disponível para chamados"]').should("be.enabled");
});

Cypress.Commands.add("prepararMecanico", (disponivel = true) => {
  cy.entrar("mecanico");
  cy.visitar("/mecanico/perfil");
  cy.get("#nome", { timeout: 30_000 }).should("not.have.value", "");
  cy.get("#nome")
    .invoke("val")
    .then((nome) => {
      cy.visitar("/mecanico");
      cy.contains("h1", "Painel do mecânico").should("be.visible");
      cy.definirDisponibilidade(disponivel);
      return cy.wrap(String(nome).trim());
    });
});

Cypress.Commands.add(
  "irParaListaDeMecanicos",
  (defeito = "Pneu furado", endereco = "Rua da Aurora, 300 - Boa Vista, Recife") => {
    cy.contains("button", "Preciso de socorro").click();
    cy.contains("h1, h2", "Qual é o problema?").should("be.visible");
    cy.contains("button", defeito).click();
    cy.contains("button", "Continuar").click();
    cy.contains("h1, h2", "Onde você está?").should("be.visible");
    cy.campo("Endereço ou ponto de referência").clear().type(endereco);
    cy.contains("button", "Buscar mecânicos disponíveis").click();
    cy.contains("h1, h2", "Escolha um mecânico").should("be.visible");
    cy.get('[aria-label="Carregando mecânicos"]').should("not.exist");
  },
);

export {};

/** Valor em reais como o site mostra (o Intl usa espaço não separável depois de "R$"). */
export const dinheiro = (valor: string) => new RegExp(`R\\$\\s${valor}`);
