/**
 * Dicionário de acordes — conteúdo de referência do pianochord.org.
 *
 * Aqui ficam os tipos de acorde, as fórmulas em semitons a partir da raiz e a
 * montagem das notas. Tudo é calculado a partir de nomes de notas — sem áudio e
 * sem estado — para a interface só desenhar o resultado.
 *
 * Por que a grafia é "por letra"?
 * Cada tom do acorde tem um grau (quantas letras ele avança na escala). Assim a
 * grafia sai musicalmente correta sem tabela de exceções: C7 é C–E–G–Bb, F#7 é
 * F#–A#–C#–E e Db7 é Db–F–Ab–Cb. Acordes suspensos e adicionados têm graus
 * próprios (sus2 avança 1 letra, sus4 avança 3), por isso `degrees` é explícito
 * em cada tipo — a fórmula em semitons sozinha não diz o grau.
 *
 * O conteúdo do pianochord.org foi usado apenas como referência: o texto é
 * nosso e nenhum diagrama ou trecho literal foi copiado.
 */

/**
 * Os tipos de acorde, na ordem em que aparecem na tela.
 *
 * `semitones` são os intervalos em semitons a partir da raiz.
 * `degrees` são os graus (letras avançadas na escala) de cada tom.
 *
 * @type {Array<{ id: string, symbol: string, label: string, family: string, semitones: number[], degrees: number[] }>}
 */
export const CHORD_TYPES = [
  { id: "maj", symbol: "", label: "Maior", family: "tríade", semitones: [0, 4, 7], degrees: [0, 2, 4] },
  { id: "min", symbol: "m", label: "Menor", family: "tríade", semitones: [0, 3, 7], degrees: [0, 2, 4] },
  { id: "dim", symbol: "°", label: "Diminuto", family: "tríade", semitones: [0, 3, 6], degrees: [0, 2, 4] },
  { id: "aug", symbol: "aug", label: "Aumentado", family: "tríade", semitones: [0, 4, 8], degrees: [0, 2, 4] },
  { id: "dom7", symbol: "7", label: "Dominante 7", family: "sétima", semitones: [0, 4, 7, 10], degrees: [0, 2, 4, 6] },
  { id: "maj7", symbol: "maj7", label: "Maior 7", family: "sétima", semitones: [0, 4, 7, 11], degrees: [0, 2, 4, 6] },
  { id: "min7", symbol: "m7", label: "Menor 7", family: "sétima", semitones: [0, 3, 7, 10], degrees: [0, 2, 4, 6] },
  { id: "mM7", symbol: "mM7", label: "Menor maior 7", family: "sétima", semitones: [0, 3, 7, 11], degrees: [0, 2, 4, 6] },
  { id: "dim7", symbol: "dim7", label: "Diminuto 7", family: "sétima", semitones: [0, 3, 6, 9], degrees: [0, 2, 4, 6] },
  { id: "m7b5", symbol: "m7b5", label: "Meio-diminuto 7", family: "sétima", semitones: [0, 3, 6, 10], degrees: [0, 2, 4, 6] },
  { id: "aug7", symbol: "aug7", label: "Aumentado 7", family: "sétima", semitones: [0, 4, 8, 10], degrees: [0, 2, 4, 6] },
  { id: "maj6", symbol: "6", label: "Maior 6", family: "sexta", semitones: [0, 4, 7, 9], degrees: [0, 2, 4, 5] },
  { id: "min6", symbol: "m6", label: "Menor 6", family: "sexta", semitones: [0, 3, 7, 9], degrees: [0, 2, 4, 5] },
  { id: "6/9", symbol: "6/9", label: "Maior 6/9", family: "sexta", semitones: [0, 4, 7, 9, 14], degrees: [0, 2, 4, 5, 8] },
  { id: "dom9", symbol: "9", label: "Dominante 9", family: "extensão", semitones: [0, 4, 7, 10, 14], degrees: [0, 2, 4, 6, 8] },
  { id: "maj9", symbol: "maj9", label: "Maior 9", family: "extensão", semitones: [0, 4, 7, 11, 14], degrees: [0, 2, 4, 6, 8] },
  { id: "min9", symbol: "m9", label: "Menor 9", family: "extensão", semitones: [0, 3, 7, 10, 14], degrees: [0, 2, 4, 6, 8] },
  { id: "dom11", symbol: "11", label: "Dominante 11", family: "extensão", semitones: [0, 4, 7, 10, 14, 17], degrees: [0, 2, 4, 6, 8, 10] },
  { id: "dom13", symbol: "13", label: "Dominante 13", family: "extensão", semitones: [0, 4, 7, 10, 14, 17, 21], degrees: [0, 2, 4, 6, 8, 10, 12] },
  { id: "maj13", symbol: "maj13", label: "Maior 13", family: "extensão", semitones: [0, 4, 7, 11, 14, 17, 21], degrees: [0, 2, 4, 6, 8, 10, 12] },
  { id: "min13", symbol: "m13", label: "Menor 13", family: "extensão", semitones: [0, 3, 7, 10, 14, 17, 21], degrees: [0, 2, 4, 6, 8, 10, 12] },
  { id: "m11", symbol: "m11", label: "Menor 11", family: "extensão", semitones: [0, 3, 7, 10, 14, 17], degrees: [0, 2, 4, 6, 8, 10] },
  { id: "sus2", symbol: "sus2", label: "Suspenso 2", family: "suspenso", semitones: [0, 2, 7], degrees: [0, 1, 4] },
  { id: "sus4", symbol: "sus4", label: "Suspenso 4", family: "suspenso", semitones: [0, 5, 7], degrees: [0, 3, 4] },
  { id: "7sus4", symbol: "7sus4", label: "Dominante 7 suspenso 4", family: "suspenso", semitones: [0, 5, 7, 10], degrees: [0, 3, 4, 6] },
  { id: "add2", symbol: "add2", label: "Adicionado 2", family: "adicionado", semitones: [0, 2, 4, 7], degrees: [0, 1, 2, 4] },
  { id: "add9", symbol: "add9", label: "Adicionado 9", family: "adicionado", semitones: [0, 4, 7, 14], degrees: [0, 2, 4, 8] },
  { id: "add11", symbol: "add11", label: "Adicionado 11", family: "adicionado", semitones: [0, 4, 7, 17], degrees: [0, 2, 4, 10] },
  { id: "7b5", symbol: "7b5", label: "Dominante 7 bemol 5", family: "alterado", semitones: [0, 4, 6, 10], degrees: [0, 2, 4, 6] },
  { id: "7#5", symbol: "7#5", label: "Dominante 7 sustenido 5", family: "alterado", semitones: [0, 4, 8, 10], degrees: [0, 2, 4, 6] },
  { id: "7b9", symbol: "7b9", label: "Dominante 7 bemol 9", family: "alterado", semitones: [0, 4, 7, 10, 13], degrees: [0, 2, 4, 6, 8] },
  { id: "7#9", symbol: "7#9", label: "Dominante 7 sustenido 9", family: "alterado", semitones: [0, 4, 7, 10, 15], degrees: [0, 2, 4, 6, 8] },
  { id: "7#11", symbol: "7#11", label: "Dominante 7 sustenido 11", family: "alterado", semitones: [0, 4, 7, 10, 14, 18], degrees: [0, 2, 4, 6, 8, 10] },
  { id: "13b9", symbol: "13b9", label: "Dominante 13 bemol 9", family: "alterado", semitones: [0, 4, 7, 10, 13, 21], degrees: [0, 2, 4, 6, 8, 12] },
];

const BY_ID = new Map(CHORD_TYPES.map((type) => [type.id, type]));

/** As letras da escala, na ordem. */
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];

/** A altura (0 = C) de cada letra sem acidente. */
const NATURAL_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/**
 * Converte um acidente textual em semitons.
 *
 * @param {string} texto
 * @returns {number}
 */
export function accidentalOffset(texto) {
  switch (String(texto ?? "")) {
    case "#":
      return 1;
    case "##":
      return 2;
    case "b":
      return -1;
    case "bb":
      return -2;
    default:
      return 0;
  }
}

/**
 * Converte um número de semitons no acidente correspondente.
 *
 * @param {number} n
 * @returns {string}
 */
export function accidentalName(n) {
  switch (n) {
    case -2:
      return "bb";
    case -1:
      return "b";
    case 1:
      return "#";
    case 2:
      return "##";
    default:
      return "";
  }
}

/** Resto da divisão por 12, sempre entre 0 e 11. */
function mod12(n) {
  return ((n % 12) + 12) % 12;
}

/**
 * Busca um tipo de acorde pelo id.
 *
 * @param {string} typeId
 * @returns {{ id: string, symbol: string, label: string, family: string, semitones: number[], degrees: number[] }|null}
 */
export function getChordType(typeId) {
  return BY_ID.get(typeId) ?? null;
}

/**
 * Monta um acorde a partir da raiz e do tipo.
 *
 * A grafia é feita por grau: cada tom do acorde tem um grau (quantas letras ele
 * avança na escala), então os acidentes saem corretos sem tabela de exceções.
 * Acordes suspensos e adicionados usam graus próprios.
 *
 * @param {string} root  Raiz em ASCII ("C", "F#", "Bb").
 * @param {string} typeId  Um dos ids de `CHORD_TYPES`.
 * @returns {{ symbol: string, notes: string[], quality: string, semitones: number[] }|null}
 */
export function buildChord(root, typeId) {
  const type = getChordType(typeId);
  if (!type) return null;

  const rootText = String(root ?? "");
  const rootLetter = rootText.charAt(0);
  if (!LETTERS.includes(rootLetter)) return null;

  const rootIndex = LETTERS.indexOf(rootLetter);
  const rootPc = NATURAL_PC[rootLetter] + accidentalOffset(rootText.slice(1));

  const notes = type.semitones.map((semitone, i) => {
    const letter = LETTERS[(rootIndex + type.degrees[i]) % 7];
    const alvo = mod12(rootPc + semitone);
    const diff = mod12(alvo - NATURAL_PC[letter] + 6) - 6;
    return letter + accidentalName(diff);
  });

  return {
    symbol: rootText + type.symbol,
    notes,
    quality: type.label,
    semitones: type.semitones,
  };
}

/**
 * Monta o símbolo do acorde (raiz + sufixo do tipo).
 *
 * @param {string} root
 * @param {string} typeId
 * @returns {string|null}
 */
export function chordSymbol(root, typeId) {
  const type = getChordType(typeId);
  if (!type) return null;
  return `${root}${type.symbol}`;
}

/**
 * As famílias de acordes, na ordem em que aparecem na tabela.
 *
 * @returns {string[]}
 */
export function listChordFamilies() {
  return [...new Set(CHORD_TYPES.map((type) => type.family))];
}
