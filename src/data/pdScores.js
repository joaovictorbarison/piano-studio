/**
 * Partituras originais em domínio público (PDFs de scans de edições antigas).
 *
 * Estes arquivos NÃO são patterns tocáveis do motor de partitura — são apenas
 * a imagem da partitura original, renderizada pelo ScoreViewer (pdf.js).
 * O aluno lê a partitura como faria com um PDF impresso; não há notas caindo,
 * modo espera nem áudio sincronizado.
 *
 * Coloque os arquivos em `public/scores/<id>.pdf`, usando o `id` da peça do
 * catálogo como nome de arquivo (ex.: `public/scores/brejeiro.pdf`).
 *
 * Cada entrada guarda:
 * - `src`: caminho relativo do PDF em `public/` (ex.: `/scores/brejeiro.pdf`)
 * - `credit`: crédito da edição-fonte (copiado exatamente da fonte)
 * - `license`: licença da edição-fonte
 * - `licenseUrl`: URL da licença
 * - `sourceUrl`: URL onde a partitura-fonte pode ser consultada
 * - `year`: ano de composição (para referência)
 * - `composer`: compositor
 *
 * As melodias destas peças NÃO foram transcritas nota a nota contra a fonte
 * PD (re-check falhou), então entram como ficha de escuta com PDF para leitura,
 * sem partitura tocável do motor.
 */

export const PD_PDFS = {
  brejeiro: {
    src: "/scores/brejeiro.pdf",
    credit: "Ernesto Nazareth — Brejeiro (tango brasileiro), 1ª ed. Fontes & Cia., Rio de Janeiro, 1893 (PD)",
    license: "Domínio público — Brasil (vida+70) — Nazareth †1934 — edição de 1893 em PD",
    licenseUrl: "https://imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto)",
    sourceUrl: "https://imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto)",
    year: 1893,
    composer: "Ernesto Nazareth",
  },
  "tico-tico-no-fuba": {
    src: "/scores/tico-tico-no-fuba.pdf",
    credit: "Zequinha de Abreu — Tico-Tico no Fubá (choro), edição PD (IMSLP)",
    license: "Domínio público — Brasil (vida+70) — Zequinha de Abreu †1935 — edição PD; letra de Eurico Barreiros não embutida",
    licenseUrl: "https://imslp.org/wiki/Tico-Tico_no_fub%C3%A1_(Abreu,_Zequinha)",
    sourceUrl: "https://imslp.org/wiki/Tico-Tico_no_fub%C3%A1_(Abreu,_Zequinha)",
    year: 1917,
    composer: "Zequinha de Abreu",
  },
  jura: {
    src: "/scores/jura.pdf",
    credit: "Sinhô — Jura (samba-canção), 1928 (edição PD, IMSLP)",
    license: "Domínio público — Brasil (vida+70) — Sinhô †1930 — edição PD; letra não embutida",
    licenseUrl: "https://imslp.org/wiki/Jura!_(Sinh%C3%B4)",
    sourceUrl: "https://imslp.org/wiki/Jura!_(Sinh%C3%B4)",
    year: 1928,
    composer: "Sinhô",
  },
  "com-que-roupa": {
    src: "/scores/com-que-roupa.pdf",
    credit: "Noel Rosa — Com que roupa? (samba), c. 1930 (edição PD, IMSLP)",
    license: "Domínio público — Brasil (vida+70) — Noel Rosa †1937 — edição PD; letra não embutida",
    licenseUrl: "https://imslp.org/wiki/Com_que_roupa%3F_(Rosa,_Noel)",
    sourceUrl: "https://imslp.org/wiki/Com_que_roupa%3F_(Rosa,_Noel)",
    year: 1930,
    composer: "Noel Rosa",
  },
  "peixe-vivo": {
    src: "/scores/peixe-vivo.pdf",
    credit: "Peixe Vivo — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Peixe_vivo",
    sourceUrl: "https://pt.wikisource.org/wiki/Peixe_vivo",
    year: null,
    composer: "Tradicional",
  },
  "o-cravo-e-a-rosa": {
    src: "/scores/o-cravo-e-a-rosa.pdf",
    credit: "O Cravo e a Rosa — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/O_cravo_e_a_rosa",
    sourceUrl: "https://pt.wikisource.org/wiki/O_cravo_e_a_rosa",
    year: null,
    composer: "Tradicional",
  },
  "se-esta-rua-fosse-minha": {
    src: "/scores/se-esta-rua-fosse-minha.pdf",
    credit: "Se Esta Rua Fosse Minha — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Se_esta_rua_fosse_minha",
    sourceUrl: "https://pt.wikisource.org/wiki/Se_esta_rua_fosse_minha",
    year: null,
    composer: "Tradicional",
  },
  "terezinha-de-jesus": {
    src: "/scores/terezinha-de-jesus.pdf",
    credit: "Terezinha de Jesus — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Terezinha_de_jesus",
    sourceUrl: "https://pt.wikisource.org/wiki/Terezinha_de_jesus",
    year: null,
    composer: "Tradicional",
  },
  "a-canoa-virou": {
    src: "/scores/a-canoa-virou.pdf",
    credit: "A Canoa Virou — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/A_canoa_virou",
    sourceUrl: "https://pt.wikisource.org/wiki/A_canoa_virou",
    year: null,
    composer: "Tradicional",
  },
  "fui-no-tororo": {
    src: "/scores/fui-no-tororo.pdf",
    credit: "Fui no Tororó — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Fui_no_tororo",
    sourceUrl: "https://pt.wikisource.org/wiki/Fui_no_tororo",
    year: null,
    composer: "Tradicional",
  },
  "sapo-cururu": {
    src: "/scores/sapo-cururu.pdf",
    credit: "Sapo Cururu — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Sapo_cururu",
    sourceUrl: "https://pt.wikisource.org/wiki/Sapo_cururu",
    year: null,
    composer: "Tradicional",
  },
  "cai-cai-balao": {
    src: "/scores/cai-cai-balao.pdf",
    credit: "Cai, Cai, Balão — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Cai_cai_balao",
    sourceUrl: "https://pt.wikisource.org/wiki/Cai_cai_balao",
    year: null,
    composer: "Tradicional",
  },
  "marcha-soldado": {
    src: "/scores/marcha-soldado.pdf",
    credit: "Marcha Soldado — marcha infantil tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/Marcha_soldado",
    sourceUrl: "https://pt.wikisource.org/wiki/Marcha_soldado",
    year: null,
    composer: "Tradicional",
  },
  "a-barata-diz-que-tem": {
    src: "/scores/a-barata-diz-que-tem.pdf",
    credit: "A Barata Diz Que Tem — cantiga de roda tradicional (PD, tradição oral)",
    license: "Domínio público (tradicional) — sem autor conhecido — edição PD",
    licenseUrl: "https://pt.wikisource.org/wiki/A_barata_diz_que_tem",
    sourceUrl: "https://pt.wikisource.org/wiki/A_barata_diz_que_tem",
    year: null,
    composer: "Tradicional",
  },
  odeon: {
    src: "/scores/odeon.pdf",
    credit: "Ernesto Nazareth — Odeon (tango brasileiro), 1910 (edição PD, IMSLP)",
    license: "Domínio público — Brasil (vida+70) — Nazareth †1934 — edição PD",
    licenseUrl: "https://imslp.org/wiki/Odeon_(Nazareth,_Ernesto)",
    sourceUrl: "https://imslp.org/wiki/Odeon_(Nazareth,_Ernesto)",
    year: 1910,
    composer: "Ernesto Nazareth",
  },
  "corta-jaca": {
    src: "/scores/corta-jaca.pdf",
    credit: "Chiquinha Gonzaga — Corta-Jaca (Gaúcho, tango/maxixe), 1895 (publ. 1896) (edição PD)",
    license: "Domínio público — Brasil (vida+70) — Gonzaga †1935 — edição PD",
    licenseUrl: "https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-corta-jaca",
    sourceUrl: "https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-corta-jaca",
    year: 1895,
    composer: "Chiquinha Gonzaga",
  },
  "fita-amarela": {
    src: "/scores/fita-amarela.pdf",
    credit: "Noel Rosa — Fita amarela (samba), c. 1933 (edição PD)",
    license: "Domínio público — Brasil (vida+70) — Noel Rosa †1937 — edição PD",
    licenseUrl: "https://imslp.org/wiki/Com_que_roupa%3F_(Rosa,_Noel)",
    sourceUrl: "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-fita-amarela/",
    year: 1933,
    composer: "Noel Rosa",
  },
  "palpite-infeliz": {
    src: "/scores/palpite-infeliz.pdf",
    credit: "Noel Rosa — Palpite infeliz (samba), 1935 (edição PD)",
    license: "Domínio público — Brasil (vida+70) — Noel Rosa †1937 — edição PD",
    licenseUrl: "https://imslp.org/wiki/Com_que_roupa%3F_(Rosa,_Noel)",
    sourceUrl: "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-palpite-infeliz/",
    year: 1935,
    composer: "Noel Rosa",
  },
  "ultimo-desejo": {
    src: "/scores/ultimo-desejo.pdf",
    credit: "Noel Rosa — Último desejo (samba), 1937 (edição PD)",
    license: "Domínio público — Brasil (vida+70) — Noel Rosa †1937 (autoria sem Vadico, verificada) — edição PD",
    licenseUrl: "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-ultimo-desejo/",
    sourceUrl: "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-ultimo-desejo/",
    year: 1937,
    composer: "Noel Rosa",
  },
};

/**
 * Busca os dados do PDF de domínio público de uma peça pelo `id` do catálogo.
 *
 * @param {string|null|undefined} catalogId
 * @returns {Object|null}
 */
export function getPdPdf(catalogId) {
  if (!catalogId) return null;
  return PD_PDFS[String(catalogId)] ?? null;
}
