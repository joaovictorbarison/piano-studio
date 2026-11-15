/**
 * Ponte de tonalidade entre português e ASCII (motor de partitura — Lote 1).
 *
 * Por que este arquivo existe?
 * Porque o app fala em duas línguas. Os catálogos (`levadaCatalog.js` e
 * `pieceCatalog.js`) escrevem a tonalidade em português — "Dó maior",
 * "Fá sustenido menor" —, mas o motor de partitura trabalha em ASCII: "C",
 * "F#", "Bb". É a mesma grafia que `theory.js` já usa em `NOTE_TO_PC`,
 * `MAJOR_SCALES` e `MINOR_SCALES`.
 *
 * Aqui ninguém é reescrito: as grafias em português dos catálogos são
 * traduzidas para o ASCII que o motor entende, e vice-versa.
 *
 * Convenção de grafia (a mesma de `theory.js`): bemol é `b` e sustenido é
 * `#` — "Bb", "F#" — nunca "A#" para "Si bemol". Toda tônica ASCII deste
 * arquivo existe em `NOTE_TO_PC`.
 */

/**
 * Tônicas em português → tônica em ASCII.
 *
 * Cobre as 12 alturas do diatônico com as duas grafias alternativas quando
 * elas existem: "Dó sustenido" e "Ré bemol" são a mesma altura (Dó#/Ré♭), e
 * assim por diante. As grafias são as que já aparecem nos catálogos
 * ("Fá sustenido", "Si bemol", "Mi bemol", "Ré bemol").
 *
 * @type {Record<string, string>}
 */
export const PORTUGUESE_TONICS = {
  Dó: "C",
  "Dó sustenido": "C#",
  Ré: "D",
  "Ré bemol": "Db",
  "Ré sustenido": "D#",
  Mi: "E",
  "Mi bemol": "Eb",
  Fá: "F",
  "Fá sustenido": "F#",
  Sol: "G",
  "Sol bemol": "Gb",
  "Sol sustenido": "G#",
  Lá: "A",
  "Lá bemol": "Ab",
  "Lá sustenido": "A#",
  Si: "B",
  "Si bemol": "Bb",
};

/** Modos em português → modos do motor. */
const MODES = new Map([
  ["maior", "major"],
  ["menor", "minor"],
]);

/** Modos do motor → nome em português (o mesmo mapa, visto pelo outro lado). */
const MODE_LABELS = new Map([...MODES].map(([word, mode]) => [mode, word]));

/**
 * Uma tonalidade em português: tônica + modo, com o modo na última palavra.
 *
 * O `(.+)` é guloso, então a divisão cai na **última** ocorrência de
 * " maior" / " menor". O que fica antes tem de ser uma tônica conhecida, e
 * sobra de texto depois do modo não é tonalidade.
 */
const KEY_PATTERN = /^(.+)\s+(maior|menor)$/;

/**
 * Normaliza um texto para comparar nomes de tonalidade.
 *
 * Tira o acento, ignora a caixa e aperta os espaços: "Fá  sustenido",
 * "fa sustenido" e "Fá Sustenido" são a mesma coisa.
 *
 * @param {unknown} value
 * @returns {string}
 */
function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Tônica normalizada (sem acento, em minúsculas) → tônica ASCII. */
const TONICS_BY_TEXT = new Map(
  Object.entries(PORTUGUESE_TONICS).map(([name, ascii]) => [
    normalizeText(name),
    ascii,
  ]),
);

/** Tônica ASCII normalizada → nome em português. */
const NAMES_BY_ASCII = new Map(
  Object.entries(PORTUGUESE_TONICS).map(([name, ascii]) => [
    normalizeText(ascii),
    name,
  ]),
);

/**
 * Lê uma tonalidade escrita em português.
 *
 * O texto é dividido na última ocorrência de " maior" / " menor": o que vem
 * antes é a tônica, a palavra achada é o modo. Texto sem modo ou com tônica
 * desconhecida não é tonalidade — devolve `null`.
 *
 * @param {string} text
 * @returns {{ tonic: string, mode: "major"|"minor" }|null}
 */
export function parsePortugueseKey(text) {
  const normalized = normalizeText(text);
  if (!normalized) return null;

  const match = KEY_PATTERN.exec(normalized);
  if (!match) return null;

  const tonic = TONICS_BY_TEXT.get(match[1].trim());
  if (!tonic) return null;

  return { tonic, mode: MODES.get(match[2]) };
}

/**
 * Escreve uma tonalidade em português.
 *
 * É o inverso de `parsePortugueseKey`: "C" + "major" viram "Dó maior".
 *
 * Tônica sem nome em português na tabela (ou modo fora de "major"/"minor")
 * passa direto, sem inventar tradução.
 *
 * @param {{ tonic: string, mode: "major"|"minor" }} key
 * @returns {string}
 */
export function formatKey({ tonic, mode } = {}) {
  const ascii = String(tonic ?? "").trim();
  const name = NAMES_BY_ASCII.get(normalizeText(ascii)) ?? ascii;
  const label = MODE_LABELS.get(mode) ?? String(mode ?? "");

  return `${name} ${label}`.trim();
}
