/**
 * Quiz de teoria (F3).
 *
 * As perguntas são geradas a partir do ciclo das quintas e do campo harmônico,
 * com um sorteio determinístico: a mesma semente produz o mesmo desafio. Isso
 * permite repetir o "desafio do dia" e testar o gerador sem depender do acaso.
 */

import {
  CIRCLE_OF_FIFTHS,
  NOTE_TO_PC,
  buildHarmonicField,
  getAccidentalLabel,
  getPositionNames,
} from "../data/theory.js";

export const QUIZ_THEMES = [
  { id: "armaduras", label: "Armações" },
  { id: "relativas", label: "Relativas" },
  { id: "quintas", label: "Quintas" },
  { id: "campos", label: "Campos" },
  { id: "qualidades", label: "Qualidades" },
];

/** Tonalidades com até dois acidentes, para quem está começando. */
const EASY_KEY_IDS = ["C", "G", "F", "D", "Bb"];

const EASY_THEMES = ["armaduras", "relativas", "quintas"];
const ALL_THEMES = QUIZ_THEMES.map((theme) => theme.id);

/**
 * Temas que fazem sentido para cada nível.
 *
 * O nível 1 fica nos três temas que não dependem do campo harmônico; campos e
 * qualidades entram a partir do nível 2. A interface usa esta lista para não
 * oferecer uma escolha que o gerador vai ignorar.
 *
 * @param {1|2|3} level
 * @returns {string[]}
 */
export function getAvailableThemes(level) {
  return level === 1 ? [...EASY_THEMES] : [...ALL_THEMES];
}

/**
 * Hash FNV-1a de uma semente em texto.
 *
 * @param {string} seed
 * @returns {number}
 */
function hashSeed(seed) {
  const text = String(seed ?? "");
  let hash = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

/**
 * Gerador pseudoaleatório determinístico (mulberry32).
 *
 * @param {string} seed
 * @returns {() => number} valores em [0, 1)
 */
export function createSeededRandom(seed) {
  let state = hashSeed(seed);

  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Traduz o nível guardado nas configurações para 1, 2 ou 3.
 *
 * @param {string|null|undefined} level
 * @returns {1|2|3}
 */
export function levelFromSettings(level) {
  if (level === "basico" || level === "intermediario") return 2;
  if (level === "avancado") return 3;
  return 1;
}

/**
 * Embaralha uma cópia da lista (Fisher–Yates semeado).
 *
 * @template T
 * @param {T[]} items
 * @param {() => number} rng
 * @returns {T[]}
 */
function shuffle(items, rng) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }

  return copy;
}

/**
 * Monta o baralho de perguntas possíveis para o nível.
 *
 * Cada combinação de tonalidade e tema vira um ou mais planos. Temas que só
 * têm uma pergunta por tonalidade recebem uma segunda direção (menor→maior,
 * antes→depois, tonalidade→armação), o que permite chegar a 10 perguntas sem
 * repetir o enunciado no nível iniciante.
 *
 * @param {string[]} keyIds
 * @param {string[]} themes
 * @returns {Array<object>}
 */
function buildQuestionSpecs(keyIds, themes) {
  const specs = [];

  for (const theme of themes) {
    for (const keyId of keyIds) {
      if (theme === "campos") {
        for (const mode of ["major", "minor"]) {
          for (let degree = 1; degree <= 7; degree += 1) {
            specs.push({ keyId, theme, mode, degree });
          }
        }
      } else if (theme === "qualidades") {
        for (let degree = 1; degree <= 7; degree += 1) {
          specs.push({ keyId, theme, degree });
        }
      } else {
        for (const direction of [0, 1]) {
          specs.push({ keyId, theme, direction });
        }
      }
    }
  }

  return specs;
}

/**
 * Retira `count` planos de um baralho embaralhado.
 *
 * Quando o pedido é maior que o baralho, uma nova cópia embaralhada é
 * acrescentada; assim o quiz sempre devolve o número pedido.
 *
 * @param {Array<object>} specs
 * @param {number} count
 * @param {() => number} rng
 * @returns {Array<object>}
 */
function drawSpecs(specs, count, rng) {
  if (specs.length === 0) return [];

  const drawn = [];

  while (drawn.length < count) {
    drawn.push(...shuffle(specs, rng));
  }

  return drawn.slice(0, count);
}

/**
 * Monta quatro opções únicas com a resposta certa e embaralha.
 *
 * @param {string} answer
 * @param {string[]} candidates
 * @param {() => number} rng
 * @returns {{ options: string[], answerIndex: number }}
 */
function buildOptions(answer, candidates, rng) {
  const options = [answer];

  for (const candidate of shuffle(candidates, rng)) {
    if (options.length === 4) break;
    if (!options.includes(candidate)) options.push(candidate);
  }

  const shuffled = shuffle(options, rng);

  return {
    options: shuffled,
    answerIndex: shuffled.indexOf(answer),
  };
}

/**
 * Escolhe a grafia da posição (só F#/Gb muda de nome).
 *
 * @param {object} position
 * @param {() => number} rng
 * @param {"sharp"|"flat"} [forcedSpelling]
 * @returns {{ names: {major: string, minor: string}, spelling: "sharp"|"flat" }}
 */
function resolveNames(position, rng, forcedSpelling) {
  const spelling =
    forcedSpelling ?? (rng() < 0.5 ? "sharp" : "flat");

  return {
    names: getPositionNames(position, spelling),
    spelling,
  };
}

function accidentalType(position, spelling) {
  if (position.accidentals === 0) return "natural";
  if (position.type === "flat") return "flat";
  if (position.type === "sharp") return "sharp";
  return spelling === "flat" ? "flat" : "sharp";
}

function buildArmaduras({ position, names, spelling, direction = 0 }) {
  const type = accidentalType(position, spelling);
  const answer = getAccidentalLabel(position.accidentals, type);
  const explanation =
    position.accidentals === 0
      ? `A armação de ${names.major} maior não tem acidentes.`
      : `A armação de ${names.major} maior tem ${answer}.`;

  if (direction === 1) {
    return {
      prompt:
        position.accidentals === 0
          ? "Qual tonalidade maior não tem acidentes?"
          : `Qual tonalidade maior tem ${answer}?`,
      answer: names.major,
      candidates: CIRCLE_OF_FIFTHS.filter(
        (entry) => entry.id !== position.id,
      ).map((entry) => getPositionNames(entry, spelling).major),
      explanation,
    };
  }

  return {
    prompt: `Quantos acidentes tem ${names.major} maior?`,
    answer,
    candidates: [0, 1, 2, 3, 4, 5, 6]
      .filter((count) => count !== position.accidentals)
      .map((count) => getAccidentalLabel(count, type)),
    explanation,
  };
}

function buildRelativas({ position, names, spelling, direction = 0 }) {
  if (direction === 1) {
    return {
      prompt: `Qual é a relativa maior de ${names.minor} menor?`,
      answer: names.major,
      candidates: CIRCLE_OF_FIFTHS.filter(
        (entry) => entry.id !== position.id,
      ).map((entry) => getPositionNames(entry, spelling).major),
      explanation: `A relativa maior de ${names.minor} menor é ${names.major}; as duas compartilham a mesma armação.`,
    };
  }

  return {
    prompt: `Qual é a relativa menor de ${names.major} maior?`,
    answer: names.minor,
    candidates: CIRCLE_OF_FIFTHS.filter(
      (entry) => entry.id !== position.id,
    ).map((entry) => getPositionNames(entry, spelling).minor),
    explanation: `A relativa menor de ${names.major} maior é ${names.minor}; as duas compartilham a mesma armação.`,
  };
}

function buildQuintas({ position, names, spelling, direction = 0 }) {
  const index = CIRCLE_OF_FIFTHS.findIndex((entry) => entry.id === position.id);
  const targetIndex =
    direction === 1
      ? (index - 1 + CIRCLE_OF_FIFTHS.length) % CIRCLE_OF_FIFTHS.length
      : (index + 1) % CIRCLE_OF_FIFTHS.length;
  const target = CIRCLE_OF_FIFTHS[targetIndex];
  const targetNames = getPositionNames(target, spelling);

  const candidates = CIRCLE_OF_FIFTHS.filter(
    (entry) => entry.id !== target.id,
  ).map((entry) => getPositionNames(entry, spelling).major);

  if (direction === 1) {
    return {
      prompt: `No ciclo das quintas, qual tonalidade vem antes de ${names.major}?`,
      answer: targetNames.major,
      candidates,
      explanation: `Descer uma quinta a partir de ${names.major} leva a ${targetNames.major}; no ciclo, isso é andar no sentido anti-horário.`,
    };
  }

  return {
    prompt: `No ciclo das quintas, qual tonalidade vem depois de ${names.major}?`,
    answer: targetNames.major,
    candidates,
    explanation: `Subir uma quinta a partir de ${names.major} leva a ${targetNames.major}; no ciclo, isso é andar no sentido horário.`,
  };
}

function buildCampos({ names, mode = "major", degree = 1 }) {
  const tonic = mode === "major" ? names.major : names.minor;
  const field = buildHarmonicField(tonic, mode);
  const chord = field[degree - 1];
  const modeLabel = mode === "major" ? "maior" : "menor natural";

  return {
    prompt: `Qual é o acorde do grau ${chord.roman} em ${tonic} ${modeLabel}?`,
    answer: chord.symbol,
    candidates: field
      .filter((entry) => entry.degree !== chord.degree)
      .map((entry) => entry.symbol),
    explanation: `Em ${tonic} ${modeLabel}, o grau ${chord.roman} é ${chord.symbol}, formado por ${chord.notes.join(", ")}.`,
  };
}

function buildQualidades({ names, degree = 1 }) {
  const field = buildHarmonicField(names.major, "major");
  const chord = field[degree - 1];
  const root = NOTE_TO_PC[chord.notes[0]];
  const third = (NOTE_TO_PC[chord.notes[1]] - root + 12) % 12;
  const fifth = (NOTE_TO_PC[chord.notes[2]] - root + 12) % 12;

  return {
    prompt: `Qual é a qualidade do acorde de grau ${chord.roman} em ${names.major} maior?`,
    answer: chord.quality,
    candidates: ["maior", "menor", "diminuto", "aumentado"],
    explanation: `O acorde ${chord.symbol} (${chord.notes.join("-")}) tem terça de ${third} e quinta de ${fifth} semitons, o que forma a qualidade ${chord.quality}.`,
  };
}

const BUILDERS = {
  armaduras: buildArmaduras,
  relativas: buildRelativas,
  quintas: buildQuintas,
  campos: buildCampos,
  qualidades: buildQualidades,
};

/**
 * Gera um quiz determinístico.
 *
 * @param {{
 *   level?: 1|2|3,
 *   theme?: string,
 *   count?: number,
 *   seed?: string
 * }} [input]
 * @returns {Array<{
 *   id: string,
 *   theme: string,
 *   level: number,
 *   keyId: string,
 *   prompt: string,
 *   options: string[],
 *   answerIndex: number,
 *   explanation: string
 * }>}
 */
export function createQuiz({
  level = 1,
  theme = "mixed",
  count = 10,
  seed = "quiz",
} = {}) {
  const numericLevel = level === 3 ? 3 : level === 2 ? 2 : 1;
  const rng = createSeededRandom(seed);

  const keyIds =
    numericLevel === 1 ? EASY_KEY_IDS : CIRCLE_OF_FIFTHS.map((item) => item.id);
  const availableThemes = getAvailableThemes(numericLevel);
  const fixedTheme = availableThemes.includes(theme) ? theme : null;
  const themes = fixedTheme ? [fixedTheme] : availableThemes;
  const total = Math.max(0, Math.round(Number(count) || 0));

  const specs = buildQuestionSpecs(keyIds, themes);
  const plans = drawSpecs(specs, total, rng);

  return plans.map((spec, index) => {
    const position = CIRCLE_OF_FIFTHS.find((item) => item.id === spec.keyId);
    const { names, spelling } = resolveNames(position, rng);

    const built = BUILDERS[spec.theme]({
      position,
      names,
      spelling,
      ...spec,
    });

    const { options, answerIndex } = buildOptions(
      built.answer,
      built.candidates,
      rng,
    );

    return {
      id: `q_${index}_${seed}`,
      theme: spec.theme,
      level: numericLevel,
      keyId: spec.keyId,
      prompt: built.prompt,
      options,
      answerIndex,
      explanation: built.explanation,
    };
  });
}
