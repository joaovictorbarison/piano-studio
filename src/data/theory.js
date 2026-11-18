/**
 * Teoria musical em dados puros (F3).
 *
 * Aqui ficam o ciclo das quintas, as escalas maior e menor natural e o campo
 * harmônico. Tudo é calculado a partir de nomes de notas — sem áudio e sem
 * estado — para a interface só desenhar o resultado.
 *
 * Por que duas grafias?
 * F# maior e Gb maior soam igual, mas se escrevem de formas diferentes. Cada
 * uma tem a sua escala, para o campo harmônico sair com a grafia correta
 * (E#° em F# maior, F° em Gb maior) em vez de um acorde enarmônico errado.
 */

export const SHARP_ORDER = ["F#", "C#", "G#", "D#", "A#", "E#", "B#"];
export const FLAT_ORDER = ["Bb", "Eb", "Ab", "Db", "Gb", "Cb", "Fb"];

/**
 * Classe de altura (0 = C) de cada grafia usada nas escalas.
 *
 * @type {Record<string, number>}
 */
export const NOTE_TO_PC = {
  C: 0,
  "C#": 1,
  D: 2,
  "D#": 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11,
  Db: 1,
  Eb: 3,
  "B#": 0,
  // Bemóis e sustenidos duplos: aparecem na grafia de acordes como Cdim7
  // (C–Eb–Gb–Bbb) e em empréstimos modais.
  Cbb: 10,
  Dbb: 0,
  Ebb: 2,
  Fbb: 3,
  Gbb: 5,
  Abb: 7,
  Bbb: 9,
  "C##": 2,
  "D##": 4,
  "E##": 6,
  "F##": 7,
  "G##": 9,
  "A##": 11,
  "B##": 1,
};

/**
 * As 12 posições do ciclo das quintas.
 *
 * `accidentals` conta sustenidos (type "sharp") ou bemóis (type "flat").
 * A posição F#/Gb representa as duas grafias no mesmo lugar do ciclo.
 *
 * @type {Array<{
 *   id: string,
 *   major: string,
 *   majorFlat: string,
 *   minor: string,
 *   minorFlat: string,
 *   accidentals: number,
 *   type: "natural"|"sharp"|"flat"|"enharmonic"
 * }>}
 */
export const CIRCLE_OF_FIFTHS = [
  { id: "C", major: "C", majorFlat: "C", minor: "A", minorFlat: "A", accidentals: 0, type: "natural" },
  { id: "G", major: "G", majorFlat: "G", minor: "E", minorFlat: "E", accidentals: 1, type: "sharp" },
  { id: "D", major: "D", majorFlat: "D", minor: "B", minorFlat: "B", accidentals: 2, type: "sharp" },
  { id: "A", major: "A", majorFlat: "A", minor: "F#", minorFlat: "F#", accidentals: 3, type: "sharp" },
  { id: "E", major: "E", majorFlat: "E", minor: "C#", minorFlat: "C#", accidentals: 4, type: "sharp" },
  { id: "B", major: "B", majorFlat: "B", minor: "G#", minorFlat: "G#", accidentals: 5, type: "sharp" },
  { id: "F#/Gb", major: "F#", majorFlat: "Gb", minor: "D#", minorFlat: "Eb", accidentals: 6, type: "enharmonic" },
  { id: "Db", major: "Db", majorFlat: "Db", minor: "Bb", minorFlat: "Bb", accidentals: 5, type: "flat" },
  { id: "Ab", major: "Ab", majorFlat: "Ab", minor: "F", minorFlat: "F", accidentals: 4, type: "flat" },
  { id: "Eb", major: "Eb", majorFlat: "Eb", minor: "C", minorFlat: "C", accidentals: 3, type: "flat" },
  { id: "Bb", major: "Bb", majorFlat: "Bb", minor: "G", minorFlat: "G", accidentals: 2, type: "flat" },
  { id: "F", major: "F", majorFlat: "F", minor: "D", minorFlat: "D", accidentals: 1, type: "flat" },
];

/**
 * Escalas maiores com a grafia própria de cada tonalidade.
 *
 * F# e Gb aparecem as duas: são a mesma altura, mas o campo harmônico de cada
 * uma usa notas diferentes.
 *
 * @type {Record<string, string[]>}
 */
export const MAJOR_SCALES = {
  C: ["C", "D", "E", "F", "G", "A", "B"],
  G: ["G", "A", "B", "C", "D", "E", "F#"],
  D: ["D", "E", "F#", "G", "A", "B", "C#"],
  A: ["A", "B", "C#", "D", "E", "F#", "G#"],
  E: ["E", "F#", "G#", "A", "B", "C#", "D#"],
  B: ["B", "C#", "D#", "E", "F#", "G#", "A#"],
  "F#": ["F#", "G#", "A#", "B", "C#", "D#", "E#"],
  Gb: ["Gb", "Ab", "Bb", "Cb", "Db", "Eb", "F"],
  Db: ["Db", "Eb", "F", "Gb", "Ab", "Bb", "C"],
  Ab: ["Ab", "Bb", "C", "Db", "Eb", "F", "G"],
  Eb: ["Eb", "F", "G", "Ab", "Bb", "C", "D"],
  Bb: ["Bb", "C", "D", "Eb", "F", "G", "A"],
  F: ["F", "G", "A", "Bb", "C", "D", "E"],
};

/**
 * Escalas menores naturais (relativas menores do ciclo).
 *
 * D# e Eb também aparecem as duas, pela mesma razão de F# e Gb.
 *
 * @type {Record<string, string[]>}
 */
export const MINOR_SCALES = {
  A: ["A", "B", "C", "D", "E", "F", "G"],
  E: ["E", "F#", "G", "A", "B", "C", "D"],
  B: ["B", "C#", "D", "E", "F#", "G", "A"],
  "F#": ["F#", "G#", "A", "B", "C#", "D", "E"],
  "C#": ["C#", "D#", "E", "F#", "G#", "A", "B"],
  "G#": ["G#", "A#", "B", "C#", "D#", "E", "F#"],
  "D#": ["D#", "E#", "F#", "G#", "A#", "B", "C#"],
  Eb: ["Eb", "F", "Gb", "Ab", "Bb", "Cb", "Db"],
  Bb: ["Bb", "C", "Db", "Eb", "F", "Gb", "Ab"],
  F: ["F", "G", "Ab", "Bb", "C", "Db", "Eb"],
  C: ["C", "D", "Eb", "F", "G", "Ab", "Bb"],
  G: ["G", "A", "Bb", "C", "D", "Eb", "F"],
  D: ["D", "E", "F", "G", "A", "Bb", "C"],
};

const ROMAN_DEGREES = {
  major: ["I", "ii", "iii", "IV", "V", "vi", "vii°"],
  minor: ["i", "ii°", "III", "iv", "v", "VI", "VII"],
};

/**
 * Devolve os nomes maior e menor de uma posição do ciclo.
 *
 * @param {{ major: string, majorFlat: string, minor: string, minorFlat: string }} position
 * @param {"sharp"|"flat"} [spelling]
 * @returns {{ major: string, minor: string }}
 */
export function getPositionNames(position, spelling = "sharp") {
  const flat = spelling === "flat";

  return {
    major: flat ? position.majorFlat : position.major,
    minor: flat ? position.minorFlat : position.minor,
  };
}

/**
 * Descreve os acidentes de uma tonalidade em português.
 *
 * @param {number} accidentals
 * @param {"natural"|"sharp"|"flat"|"enharmonic"} [type]
 * @returns {string}
 */
export function getAccidentalLabel(accidentals, type = "natural") {
  const count = Math.max(0, Math.round(Number(accidentals) || 0));
  if (count === 0) return "sem acidentes";

  if (type === "flat") {
    const names = FLAT_ORDER.slice(0, count).join(", ");
    return `${count} ${count === 1 ? "bemol" : "bemóis"}: ${names}`;
  }

  const names = SHARP_ORDER.slice(0, count).join(", ");
  return `${count} ${count === 1 ? "sustenido" : "sustenidos"}: ${names}`;
}

/**
 * Busca a escala de uma tonalidade.
 *
 * @param {string} tonic
 * @param {"major"|"minor"} [mode]
 * @returns {string[]|null}
 */
export function getScale(tonic, mode = "major") {
  const table = mode === "minor" ? MINOR_SCALES : MAJOR_SCALES;
  const scale = table[String(tonic ?? "")];

  return scale ? [...scale] : null;
}

/**
 * Monta o campo harmônico de uma tonalidade.
 *
 * Empilha duas terças sobre cada grau da escala (1-3-5, 2-4-6, ...). A
 * qualidade vem dos intervalos em semitons: 4+7 maior, 3+7 menor, 3+6
 * diminuto. O romano segue a tabela de graus do modo.
 *
 * @param {string} tonic
 * @param {"major"|"minor"} [mode]
 * @returns {Array<{
 *   degree: number,
 *   roman: string,
 *   symbol: string,
 *   quality: "maior"|"menor"|"diminuto",
 *   notes: string[]
 * }>}
 */
export function buildHarmonicField(tonic, mode = "major") {
  const scale = getScale(tonic, mode);
  if (!scale) return [];

  // Repetimos a escala para os graus altos buscarem a terça e a quinta na
  // oitava seguinte sem precisar de aritmética de índice negativa.
  const extended = [...scale, ...scale];

  return scale.map((_, degree) => {
    const notes = [extended[degree], extended[degree + 2], extended[degree + 4]];
    const root = NOTE_TO_PC[notes[0]];
    const third = (NOTE_TO_PC[notes[1]] - root + 12) % 12;
    const fifth = (NOTE_TO_PC[notes[2]] - root + 12) % 12;

    let quality = "maior";
    let suffix = "";

    if (third === 3 && fifth === 7) {
      quality = "menor";
      suffix = "m";
    } else if (third === 3 && fifth === 6) {
      quality = "diminuto";
      suffix = "°";
    }

    return {
      degree: degree + 1,
      roman: ROMAN_DEGREES[mode === "minor" ? "minor" : "major"][degree],
      symbol: `${notes[0]}${suffix}`,
      quality,
      notes,
    };
  });
}

/**
 * Escalas maiores estendidas para as tonalidades de 6/7 acidentes.
 *
 * F# e Gb já aparecem no mapa acima (mesma altura); estes são os relativos
 * alterados para a grafia exclusiva de cada ascendente sustenido/bemolizado.
 */
Object.assign(MAJOR_SCALES, {
  "C#": ["C#", "D#", "E#", "F#", "G#", "A#", "B#"],
  Cb: ["Cb", "Db", "Eb", "Fb", "Gb", "Ab", "Bb"],
  B: ["B", "C#", "D#", "E", "F#", "G#", "A#"],
});
