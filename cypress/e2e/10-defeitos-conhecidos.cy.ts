import { conta } from "../support/commands";

/**
 * Defeitos encontrados durante os testes. Cada teste descreve o comportamento ESPERADO e
 * fica pulado (`it.skip`) enquanto o defeito existir. Depois da correção, remova o `.skip`
 * para o teste passar a proteger contra a volta do problema.
 */
describe("Defeitos conhecidos", () => {
  /**
   * BUG-02: "Sair" encerra a sessão em todos os aparelhos (signOut global), mas o outro
   * aparelho ainda tem um token de acesso válido até expirar. O proxy aceita o token
   * (getClaims) e manda "/" para "/ciclista"; o layout confere no servidor (getUser),
   * não acha a sessão e manda de volta para "/". Resultado: tela em branco em loop
   * de redirecionamento até o token expirar (até 1 hora).
   */
  it.skip("BUG-02 - sair em outro aparelho não deve deixar este em loop de redirecionamento", () => {
    const { email, senha } = conta("ciclista");

    // Aparelho A entra e guarda os cookies.
    cy.visitar("/");
    cy.preencherLogin("ciclista", email, senha);
    cy.location("pathname", { timeout: 30_000 }).should("eq", "/ciclista");
    cy.getCookies().then((cookiesDoAparelhoA) => {
      // Aparelho B entra e sai.
      cy.clearCookies();
      cy.visitar("/");
      cy.preencherLogin("ciclista", email, senha);
      cy.location("pathname", { timeout: 30_000 }).should("eq", "/ciclista");
      cy.get("header").contains("button", "Sair").filter(":visible").click();
      cy.location("pathname", { timeout: 30_000 }).should("eq", "/");

      // Aparelho A abre o app de novo: deveria cair no login.
      cy.clearCookies();
      cookiesDoAparelhoA.forEach((c) =>
        cy.setCookie(c.name, c.value, { path: c.path, secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite }),
      );
      cy.visit("/ciclista");
      cy.contains("h1", "Entrar").should("be.visible");
    });
  });

  /**
   * BUG-01: ao sair da tela inicial do ciclista enquanto o mapa ainda anima o zoom, o Leaflet
   * lança "Cannot read properties of undefined (reading '_leaflet_pos')" (erro não tratado
   * no console). Intermitente: depende do tempo da animação.
   */
  it.skip("BUG-01 - trocar de tela durante o zoom do mapa não deve gerar erro", () => {
    const erros: string[] = [];
    cy.on("uncaught:exception", (erro) => {
      erros.push(erro.message);
      return false;
    });
    cy.entrar("ciclista");
    cy.visitar("/ciclista");
    cy.get(".leaflet-container").should("be.visible");
    cy.get('nav[aria-label="Principal"]').filter(":visible").first().contains("a", "Meus chamados").click();
    cy.contains("h1", "Meus chamados").should("be.visible");
    cy.wait(1000).then(() => expect(erros).to.deep.equal([]));
  });
});
