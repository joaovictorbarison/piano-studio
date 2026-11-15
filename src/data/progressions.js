/**
 * Biblioteca de progressões — conteúdo de referência do pianochord.org.
 *
 * As progressões são guardadas como numerais romanos, então podem ser
 * transplantadas para qualquer tom. `buildProgressionChords` monta os acordes a
 * partir do tom e do modo.
 *
 * O conteúdo do pianochord.org foi usado apenas como referência: o texto é
 * nosso e nenhum diagrama ou trecho literal foi copiado.
 */

import { getScale } from "./theory.js";
import { accidentalName, accidentalOffset, buildChord } from "./chords.js";

/** Fonte comum das progressões. */
const SOURCE = {
  label: "pianochord.org",
  url: "https://www.pianochord.org/progressions.html",
};

/**
 * As 24 progressões da biblioteca.
 *
 * @type {Array<{ id: string, name: string, style: string, level: string, numerals: string[], description: string, source: { label: string, url: string } }>}
 */
export const PROGRESSIONS = [
  { id: "p-1-4-5", name: "I–IV–V", style: "Pop/Rock", level: "iniciante", numerals: ["I", "IV", "V"], description: "A base do rock e do pop dos anos 1950.", source: SOURCE },
  { id: "p-1-5-6-4", name: "I–V–vi–IV", style: "Pop/Rock", level: "iniciante", numerals: ["I", "V", "vi", "IV"], description: "A progressão mais comum do pop contemporâneo.", source: SOURCE },
  { id: "p-1-6-4-5", name: "I–vi–IV–V", style: "Pop/Rock", level: "iniciante", numerals: ["I", "vi", "IV", "V"], description: "O clássico 'quatro acordes' do pop e do folk.", source: SOURCE },
  { id: "p-1-4-5-1", name: "I–IV–V–I", style: "Clássico", level: "iniciante", numerals: ["I", "IV", "V", "I"], description: "A cadência perfeita que resolve em casa.", source: SOURCE },
  { id: "p-1-5-4", name: "I–V–IV", style: "Rock", level: "iniciante", numerals: ["I", "V", "IV"], description: "Três acordes, muito rock e blues.", source: SOURCE },
  { id: "p-1-4-6-5", name: "I–IV–vi–V", style: "Pop", level: "basico", numerals: ["I", "IV", "vi", "V"], description: "Alterna a cor maior e menor com suavidade.", source: SOURCE },
  { id: "p-1-6-5-4", name: "I–vi–V–IV", style: "Pop", level: "basico", numerals: ["I", "vi", "V", "IV"], description: "Com um acorde a menos que a anterior.", source: SOURCE },
  { id: "p-1-3-6-4-5-1", name: "I–iii–vi–IV–V–I", style: "Pop/Folk", level: "iniciante", numerals: ["I", "iii", "vi", "IV", "V", "I"], description: "Percorre os acordes vizinhos da tonalidade.", source: SOURCE },
  { id: "p-1-b7-4", name: "I–bVII–IV", style: "Rock", level: "basico", numerals: ["I", "bVII", "IV"], description: "O empréstimo do sétimo bemolado, comum no rock.", source: SOURCE },
  { id: "p-1-5-b7-4", name: "I–V–bVII–IV", style: "Pop/Rock", level: "basico", numerals: ["I", "V", "bVII", "IV"], description: "O bVII dá uma cor aberta antes do IV.", source: SOURCE },
  { id: "p-1-b7-b6-5", name: "I–bVII–bVI–V", style: "Rock", level: "intermediario", numerals: ["I", "bVII", "bVI", "V"], description: "Descida cromática do baixo, muito usada no rock.", source: SOURCE },
  { id: "p-1-b3-b7", name: "I–bIII–bVII", style: "Rock", level: "intermediario", numerals: ["I", "bIII", "bVII"], description: "Acordes do modo menor emprestados ao maior.", source: SOURCE },
  { id: "p-1-b6-5", name: "I–bVI–V", style: "Pop/Rock", level: "intermediario", numerals: ["I", "bVI", "V"], description: "O bVI dá um contraste dramático antes da dominante.", source: SOURCE },
  { id: "p-1-b3-4", name: "I–bIII–IV", style: "Rock", level: "intermediario", numerals: ["I", "bIII", "IV"], description: "Dois acordes emprestados do modo menor.", source: SOURCE },
  { id: "p-2-5-1", name: "ii–V–I", style: "Jazz", level: "intermediario", numerals: ["ii7", "V7", "Imaj7"], description: "A progressão mais importante do jazz.", source: SOURCE },
  { id: "p-1-6-2-5", name: "I–vi–ii–V", style: "Jazz", level: "intermediario", numerals: ["Imaj7", "vim7", "iim7", "V7"], description: "O turnaround clássico do repertório Americano.", source: SOURCE },
  { id: "p-1-6-2-5-1", name: "I–vi–ii–V–I", style: "Jazz", level: "intermediario", numerals: ["Imaj7", "vim7", "iim7", "V7", "Imaj7"], description: "O turnaround com a volta ao tonic no fim.", source: SOURCE },
  { id: "p-2-5-1-6", name: "ii–V–I–vi", style: "Jazz", level: "intermediario", numerals: ["iim7", "V7", "Imaj7", "vim7"], description: "O ii–V–I que escapa para o vi relativo.", source: SOURCE },
  { id: "p-1-2-5-1", name: "I–ii–V–I", style: "Jazz", level: "intermediario", numerals: ["Imaj7", "iim7", "V7", "Imaj7"], description: "Uma volta suave pela subdominante menor.", source: SOURCE },
  { id: "p-1-4-b7-3-6-2-5-1", name: "I–IV–bVII–iii–vi–ii–V–I", style: "Jazz", level: "intermediario", numerals: ["Imaj7", "IVmaj7", "bVIImaj7", "iiim7", "vim7", "iim7", "V7", "Imaj7"], description: "A 'cycle' do repertório: todos os graus em sequência.", source: SOURCE },
  { id: "p-5-3-6-2-5-1", name: "V–iii–vi–ii–V–I", style: "Jazz", level: "avancado", numerals: ["V7", "iiim7", "vim7", "iim7", "V7", "Imaj7"], description: "Uma cadeia de ii–V encadeados.", source: SOURCE },
  { id: "p-1-4-2-5", name: "I–IV–ii–V", style: "Jazz", level: "intermediario", numerals: ["Imaj7", "IVmaj7", "iim7", "V7"], description: "A subdominante maior antes da menor.", source: SOURCE },
  { id: "p-1-4-5-4", name: "I–IV–V–IV", style: "Pop/Rock", level: "iniciante", numerals: ["I", "IV", "V", "IV"], description: "O IV que retorna em vez de resolver.", source: SOURCE },
  { id: "p-1-4", name: "I–IV", style: "Pop", level: "iniciante", numerals: ["I", "IV"], description: "A relação mais simples da tonalidade.", source: SOURCE },
];

const BY_ID = new Map(PROGRESSIONS.map((progressao) => [progressao.id, progressao]));

/** Os romanos, do mais longo ao mais curto. */
const ROMANOS = ["VII", "VI", "IV", "III", "II", "V", "I", "vii", "vi", "iv", "iii", "ii", "v", "i"];

/** O grau (1 a 7) de cada romano. */
const ROMAN_DEGREE = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7,
  i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7,
};

/** Os sufixos, do mais longo ao mais curto. */
const SUFFIXES = ["maj7", "m7", "6/9", "add9", "sus4", "sus", "13", "11", "9", "7", "6"];

/**
 * Busca uma progressão pelo id.
 *
 * @param {string} id
 * @returns {object|null}
 */
export function getProgression(id) {
  return BY_ID.get(id) ?? null;
}

/**
 * Lê um numeral romano e devolve grau, acidente, qualidade e sufixo.
 *
 * @param {string} numeral
 * @returns {{ degree: number, accidental: ""|"b"|"#", qualityMark: ""|"°"|"ø", suffix: string, upper: boolean }|null}
 */
export function parseNumeral(numeral) {
  const text = String(numeral ?? "");
  if (!text) return null;

  let rest = text;
  let accidental = "";
  if (rest.startsWith("b") || rest.startsWith("#")) {
    accidental = rest.charAt(0);
    rest = rest.slice(1);
  }

  let roman = null;
  for (const candidate of ROMANOS) {
    if (rest.startsWith(candidate)) {
      roman = candidate;
      rest = rest.slice(candidate.length);
      break;
    }
  }
  if (!roman) return null;

  let qualityMark = "";
  if (rest.startsWith("°") || rest.startsWith("ø")) {
    qualityMark = rest.charAt(0);
    rest = rest.slice(1);
  }

  let suffix = "";
  for (const candidate of SUFFIXES) {
    if (rest.startsWith(candidate)) {
      suffix = candidate;
      rest = rest.slice(candidate.length);
      break;
    }
  }

  if (rest !== "") return null;

  return {
    degree: ROMAN_DEGREE[roman],
    accidental,
    qualityMark,
    suffix,
    upper: roman.charAt(0) === roman.charAt(0).toUpperCase(),
  };
}

/**
 * Devolve o tipo de acorde de um numeral.
 *
 * @param {{ qualityMark: string, suffix: string, upper: boolean }} parsed
 * @returns {string|null}
 */
function typeFromNumeral({ qualityMark, suffix, upper }) {
  if (qualityMark === "°") return suffix === "7" ? "dim7" : "dim";
  if (qualityMark === "ø") return "m7b5";

  switch (suffix) {
    case "":
      return upper ? "maj" : "min";
    case "7":
      return upper ? "dom7" : "min7";
    case "maj7":
      return "maj7";
    case "m7":
      return "min7";
    case "9":
      return upper ? "dom9" : "min9";
    case "11":
      return upper ? "dom11" : "m11";
    case "13":
      return upper ? "dom13" : "min13";
    case "6":
      return upper ? "maj6" : "min6";
    case "6/9":
      return "6/9";
    case "sus":
    case "sus4":
      return "sus4";
    case "add9":
      return "add9";
    default:
      return null;
  }
}

/**
 * Devolve a raiz de um numeral, aplicando o acidente ao grau da escala.
 *
 * @param {{ degree: number, accidental: string }} parsed
 * @param {string[]} scale
 * @returns {string}
 */
function rootFromNumeral({ degree, accidental }, scale) {
  const natural = scale[degree - 1];
  if (!accidental) return natural;

  const letter = natural.charAt(0);
  const atual = accidentalOffset(natural.slice(1));
  const delta = accidental === "b" ? -1 : 1;
  return letter + accidentalName(atual + delta);
}

/**
 * Monta os acordes de uma progressão em um tom.
 *
 * Numerais inválidos ou sem tipo conhecido são pulados.
 *
 * @param {{ numerals: string[] }} progression
 * @param {string} tonic
 * @param {"major"|"minor"} [mode]
 * @returns {Array<{ numeral: string, symbol: string, notes: string[] }>}
 */
export function buildProgressionChords(progression, tonic, mode = "major") {
  const scale = getScale(tonic, mode);
  if (!scale) return [];

  const chords = [];
  for (const numeral of progression?.numerals ?? []) {
    const parsed = parseNumeral(numeral);
    if (!parsed) continue;

    const typeId = typeFromNumeral(parsed);
    if (!typeId) continue;

    const root = rootFromNumeral(parsed, scale);
    const chord = buildChord(root, typeId);
    if (!chord) continue;

    chords.push({ numeral, symbol: chord.symbol, notes: chord.notes, typeId });
  }

  return chords;
}
