// For Node: a page as narrow as a phone's, when SCANNER_PHONE is set (stage.mjs reads this before anything of the tour).
if (process.env.SCANNER_PHONE) globalThis.matchMedia = (query) => ({ matches: /max-width/.test(query), addEventListener() {} });
