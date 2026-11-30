import "./commands";

Cypress.on("uncaught:exception", (erro) => {
  // Ruído conhecido do navegador que não indica falha do site.
  if (/ResizeObserver loop|NEXT_REDIRECT/i.test(erro.message)) return false;
  // BUG-01 (documentado em 10-defeitos-conhecidos.cy.ts): o mapa lança este erro quando a tela
  // é trocada durante a animação de zoom. Não interrompe os outros fluxos.
  if (erro.message.includes("_leaflet_pos")) return false;
  return true;
});
