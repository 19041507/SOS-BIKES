import { defineConfig } from "cypress";

/**
 * Testes de ponta a ponta do site publicado (Projeto Integrador).
 *
 * Por padrão rodam contra a produção (https://sos-bikes.vercel.app). Para outro ambiente:
 *   CYPRESS_BASE_URL=http://localhost:3000 npm run cy:run
 *
 * As contas de teste ficam em `cypress.env.json` (fora do Git). Veja `cypress.env.example.json`.
 */
export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? "https://sos-bikes.vercel.app",
    specPattern: "cypress/e2e/**/*.cy.ts",
    supportFile: "cypress/support/e2e.ts",
    viewportWidth: 1280,
    viewportHeight: 800,
    setupNodeEvents(on) {
      // Janela maior no modo headless: os prints de evidência saem legíveis, com a URL à mostra.
      on("before:browser:launch", (browser, opcoes) => {
        if (browser.name === "electron") {
          opcoes.preferences.width = 1920;
          opcoes.preferences.height = 1080;
        } else if (browser.family === "chromium") {
          opcoes.args.push("--window-size=1920,1080");
        }
        return opcoes;
      });
    },
    // O site depende do Supabase e do mapa: dá folga para respostas de rede.
    defaultCommandTimeout: 15_000,
    pageLoadTimeout: 60_000,
    // Sem novas tentativas: os fluxos criam chamados reais e não devem ser repetidos sozinhos.
    retries: 0,
    video: false,
    screenshotOnRunFailure: true,
    // Cada spec começa do zero (cookies e localStorage limpos).
    testIsolation: true,
  },
});
