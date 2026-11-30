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
