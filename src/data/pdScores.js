/**
 * Partituras em PDF disponíveis para leitura no ScoreViewer.
 *
 * Estes arquivos NÃO são patterns tocáveis do motor de partitura — são apenas
 * a imagem/edição da partitura, renderizada pelo pdf.js. O aluno lê a
 * partitura como faria com um PDF impresso; não há notas caindo, modo espera
 * nem áudio sincronizado.
 *
 * Coloque os arquivos em `public/scores/<id>.pdf`, usando o `id` da peça do
 * catálogo como nome de arquivo (ex.: `public/scores/brejeiro.pdf`).
 * `src/data/pdScores.test.js` falha se uma entrada registrada aqui não tiver
 * o arquivo correspondente em `public/scores/`.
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
 * Política de fonte (ver `docs/LICENCAS.md`):
 * - preferir sempre scans de edições antigas em domínio público (IMSLP, BBM/USP);
 * - quando a obra é PD mas só existe edição moderna, é permitido embutir a
 *   edição do Instituto Musica Brasilis sob CC BY-SA 4.0, com atribuição
 *   explícita ao editor e à instituição.
 *
 * Peças da trilha que ainda NÃO têm PDF (ficam como ficha de escuta, sem botão
 * de partitura): se-esta-rua-fosse-minha, a-canoa-virou, fui-no-tororo,
 * cai-cai-balao, marcha-soldado, a-barata-diz-que-tem. Não há scan PD
 * localizado para elas e a Musica Brasilis não publica partitura avulsa.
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
    credit:
      "Noel Rosa — Com que roupa? (samba). Editoração: Marcílio Lopes; Instituto Moreira Salles; publicada pela Musica Brasilis",
    license:
      "Edição CC BY-SA 4.0 — Instituto Musica Brasilis; obra musical em domínio público (Noel Rosa †1937)",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-com-que-roupa/",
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
    credit:
      "O Cravo e a Rosa — fac-símile de “Cantigas das creanças e do povo e danças populares”, Alexina de Magalhães Pinto (1911), p. 69/70",
    license:
      "Domínio público — obra publicada em 1911; digitalização da Biblioteca Brasiliana Guita e José Mindlin (USP)",
    licenseUrl: "https://digital.bbm.usp.br/handle/bbm/7999",
    sourceUrl: "https://digital.bbm.usp.br/handle/bbm/7999",
    year: null,
    composer: "Tradicional",
  },
  "terezinha-de-jesus": {
    src: "/scores/terezinha-de-jesus.pdf",
    credit:
      "Terezinha de Jesus — fac-símile de “Cantigas das creanças e do povo e danças populares”, Alexina de Magalhães Pinto (1911), p. 64",
    license:
      "Domínio público — obra publicada em 1911; digitalização da Biblioteca Brasiliana Guita e José Mindlin (USP)",
    licenseUrl: "https://digital.bbm.usp.br/handle/bbm/7999",
    sourceUrl: "https://digital.bbm.usp.br/handle/bbm/7999",
    year: null,
    composer: "Tradicional",
  },
  "sapo-cururu": {
    src: "/scores/sapo-cururu.pdf",
    credit:
      "Sapo Cururu — fac-símile de “Cantigas das creanças e do povo e danças populares”, Alexina de Magalhães Pinto (1911), p. 41",
    license:
      "Domínio público — obra publicada em 1911; digitalização da Biblioteca Brasiliana Guita e José Mindlin (USP)",
    licenseUrl: "https://digital.bbm.usp.br/handle/bbm/7999",
    sourceUrl: "https://digital.bbm.usp.br/handle/bbm/7999",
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
    credit:
      "Noel Rosa — Fita amarela (samba). Editoração: Thiago Rocha; Instituto Moreira Salles / Coleção José Ramos Tinhorão; publicada pela Musica Brasilis",
    license:
      "Edição CC BY-SA 4.0 — Instituto Musica Brasilis; obra musical em domínio público (Noel Rosa †1937)",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-fita-amarela/",
    year: 1933,
    composer: "Noel Rosa",
  },
  "palpite-infeliz": {
    src: "/scores/palpite-infeliz.pdf",
    credit:
      "Noel Rosa — Palpite infeliz (samba). Editoração: Thiago Rocha; Instituto Moreira Salles / Coleção José Ramos Tinhorão; publicada pela Musica Brasilis",
    license:
      "Edição CC BY-SA 4.0 — Instituto Musica Brasilis; obra musical em domínio público (Noel Rosa †1937)",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-palpite-infeliz/",
    year: 1935,
    composer: "Noel Rosa",
  },
  "ultimo-desejo": {
    src: "/scores/ultimo-desejo.pdf",
    credit:
      "Noel Rosa — Último desejo (samba). Editoração: Thiago Rocha; Instituto Moreira Salles / Coleção José Ramos Tinhorão; publicada pela Musica Brasilis",
    license:
      "Edição CC BY-SA 4.0 — Instituto Musica Brasilis; obra musical em domínio público (Noel Rosa †1937, autoria sem Vadico)",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-ultimo-desejo/",
    year: 1937,
    composer: "Noel Rosa",
  },
};

/**
 * Busca os dados do PDF de uma peça pelo `id` do catálogo.
 *
 * @param {string|null|undefined} catalogId
 * @returns {Object|null}
 */
export function getPdPdf(catalogId) {
  if (!catalogId) return null;
  return PD_PDFS[String(catalogId)] ?? null;
}
