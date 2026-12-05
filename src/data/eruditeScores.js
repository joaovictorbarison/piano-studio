/**
 * Partituras eruditas embutidas no app (F7).
 *
 * Cada item liga uma peça do repertório (`PIECE_CATALOG`) a um arquivo MIDI
 * servido por `public/scores/`, com os metadados que o player precisa:
 * tonalidade, modo, andamento e o mapa de mãos por faixa do arquivo.
 *
 * O `handMap` usa o índice da faixa do MIDI como chave:
 * `0` é a faixa de controle/metadados, e as demais recebem `"left"`,
 * `"right"` ou `"ignore"`.
 */

const MUTOPIA_LICENSE = "Domínio público";
const MUTOPIA_LICENSE_URL = "https://www.mutopiaproject.org/legal.html#publicdomain";

export const ERUDITE_SCORES = [
  {
    catalogId: "preludio-em-do-bwv-846",
    src: "/scores/preludio-em-do-bwv-846.mid",
    tonic: "C",
    mode: "major",
    bpm: 80,
    handMap: { 0: "ignore", 1: "left", 2: "right" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5",
  },
  {
    catalogId: "traumerei",
    src: "/scores/traumerei.mid",
    tonic: "F",
    mode: "major",
    bpm: 66,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504",
  },
  {
    catalogId: "gymnopedie-no-1",
    src: "/scores/gymnopedie-no-1.mid",
    tonic: "D",
    mode: "major",
    bpm: 60,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37",
  },
  {
    catalogId: "cotovia-as-estacoes",
    src: "/scores/cotovia-as-estacoes.mid",
    tonic: "G",
    mode: "minor",
    bpm: 108,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Bernd Krueger / piano-midi.de",
    license: "CC BY-SA 3.0 DE",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/de/deed.en",
    sourceUrl: "https://www.piano-midi.de/tschai.htm",
  },
  {
    catalogId: "cancao-francesa-antiga",
    src: "/scores/cancao-francesa-antiga.mid",
    tonic: "G",
    mode: "minor",
    bpm: 100,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080",
  },
  {
    catalogId: "marcha-dos-soldados-op68",
    src: "/scores/marcha-dos-soldados-op68.mid",
    tonic: "G",
    mode: "major",
    bpm: 112,
    handMap: { 0: "ignore", 1: "right", 2: "ignore", 3: "left" },
    credit: "Mutopia Project / Philippe Hézaine",
    license: "CC BY-SA 2.5",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.5/",
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=650",
  },
  {
    catalogId: "ode-a-alegria",
    src: "/scores/ode-a-alegria.mid",
    tonic: "C",
    mode: "major",
    bpm: 100,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=528",
  },
  {
    catalogId: "fur-elise",
    src: "/scores/fur-elise.mid",
    tonic: "A",
    mode: "minor",
    bpm: 72,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=931",
  },
  {
    catalogId: "greensleeves",
    src: "/scores/greensleeves.mid",
    tonic: "A",
    mode: "minor",
    bpm: 90,
    handMap: { 0: "ignore", 1: "right" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=109",
  },
  {
    catalogId: "minueto-em-sol",
    src: "/scores/minueto-em-sol.mid",
    tonic: "G",
    mode: "major",
    bpm: 108,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=75",
  },
  {
    catalogId: "clair-de-lune",
    src: "/scores/clair-de-lune.mid",
    tonic: "Db",
    mode: "major",
    bpm: 66,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1778",
  },
  {
    catalogId: "the-entertainer",
    src: "/scores/the-entertainer.mid",
    tonic: "C",
    mode: "major",
    bpm: 100,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=263",
  },
  // NOTE: "Brilha, Brilha, Estrelinha" (catalogId "brilha-brilha") was removed
  // from ERUDITE_SCORES because the source MIDI `brilha-brilha.mid` contains a
  // different song (not the children's melody). The piece remains in
  // PIECE_CATALOG with its own `notation`, but no longer claims a playable
  // MIDI that is the wrong song.
  {
    catalogId: "rondo-alla-turca",
    src: "/scores/rondo-alla-turca.mid",
    tonic: "A",
    mode: "minor",
    bpm: 120,
    handMap: { 0: "ignore", 1: "right", 2: "left" },
    credit: "Mutopia Project (domínio público)",
    license: MUTOPIA_LICENSE,
    licenseUrl: MUTOPIA_LICENSE_URL,
    sourceUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108",
  },
];

/**
 * Busca a partitura embutida de uma peça pelo id do catálogo.
 *
 * @param {string} catalogId
 * @returns {(typeof ERUDITE_SCORES)[number]|null}
 */
export function getEruditeScore(catalogId) {
  return ERUDITE_SCORES.find((score) => score.catalogId === catalogId) ?? null;
}
