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
 * Temas que fazem sentido no **quiz misto** de cada nível.
 *
 * O nível 1 fica nos três temas que não dependem do campo harmônico; campos e
 * qualidades entram a partir do nível 2. Um tema explícito passado para
 * `createQuiz` é honrado em qualquer nível; esta lista só limita o sorteio
 * misto.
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
 * Distância circular entre dois índices de uma lista fechada.
 *
 * @param {number} first
 * @param {number} second
 * @param {number} size
 * @returns {number}
 */
function circularDistance(first, second, size) {
  const difference = Math.abs(first - second) % size;
  return Math.min(difference, size - difference);
}

/**
 * Faixa de distração de cada nível.
 *
 * Iniciante recebe distratores distantes (`far`), intermediário os da mesma
 * região do ciclo (`near`) e avançado os vizinhos (até dois passos), como pede
 * o spec.
 *
 * @param {number} distance
 * @param {number} level
 * @param {{ far?: number, near?: number }} [limits]
 * @returns {boolean}
 */
function withinLevelDistance(distance, level, { far = 3, near = 3 } = {}) {
  if (level === 1) return distance >= far;
  if (level === 3) return distance <= 2;
  return distance <= near;
}

/**
 * Filtra os distratores pela faixa do nível.
 *
 * A lista de entrada já exclui a resposta. Se a faixa preferida não deixar pelo
 * menos três opções (caso de contagens perto das pontas), usa todas: é melhor
 * manter as quatro opções do que encurtar a pergunta.
 *
 * @template T
 * @param {Array<{ distance: number } & T>} entries
 * @param {number} level
 * @param {{ far?: number, near?: number }} [limits]
 * @returns {Array<{ distance: number } & T>}
 */
function preferDistractors(entries, level, limits) {
  const preferred = entries.filter(({ distance }) =>
    withinLevelDistance(distance, level, limits),
  );

  return preferred.length >= 3 ? preferred : entries;
}

/**
 * Nomes das tonalidades vizinhas de uma posição do ciclo.
 *
 * @param {string} referenceId
 * @param {number} level
 * @param {string[]} [excludedIds]
 * @param {"major"|"minor"} [field]
 * @param {"sharp"|"flat"} [spelling]
 * @returns {string[]}
 */
function circleCandidates(
  referenceId,
  level,
  excludedIds = [],
  field = "major",
  spelling = "sharp",
) {
  const size = CIRCLE_OF_FIFTHS.length;
  const referenceIndex = CIRCLE_OF_FIFTHS.findIndex(
    (entry) => entry.id === referenceId,
  );

  const entries = CIRCLE_OF_FIFTHS.map((entry, index) => ({
    entry,
    distance: circularDistance(referenceIndex, index, size),
  })).filter(
    ({ entry, distance }) =>
      distance > 0 && !excludedIds.includes(entry.id),
  );

  return preferDistractors(entries, level).map(({ entry }) =>
    getPositionNames(entry, spelling)[field],
  );
}

/**
 * Distratores de contagem de acidentes.
 *
 * @param {number} answerCount
 * @param {"sharp"|"flat"|"natural"} type
 * @param {number} level
 * @returns {string[]}
 */
function countCandidates(answerCount, type, level) {
  const entries = [0, 1, 2, 3, 4, 5, 6]
    .map((count) => ({ count, distance: Math.abs(count - answerCount) }))
    .filter(({ distance }) => distance > 0);

  return preferDistractors(entries, level, { far: 2 }).map(({ count }) =>
    getAccidentalLabel(count, type),
  );
}

/**
 * Distratores de grau dentro do mesmo campo harmônico.
 *
 * @template T
 * @param {T[]} chords
 * @param {number} referenceDegree
 * @param {number} level
 * @param {(chord: T) => string} mapper
 * @returns {string[]}
 */
function degreeCandidates(chords, referenceDegree, level, mapper) {
  const entries = chords
    .filter((chord) => chord.degree !== referenceDegree)
    .map((chord) => ({
      chord,
      distance: circularDistance(chord.degree, referenceDegree, chords.length),
    }));

  return preferDistractors(entries, level).map(({ chord }) => mapper(chord));
}

/**
 * Monta o baralho de perguntas possíveis para o nível.
 *
 * Cada combinação de tonalidade e tema vira um ou mais planos. Temas que só
 * têm uma pergunta por tonalidade recebem uma segunda direção (menor→maior,
 * antes→depois, tonalidade→armação), o que permite chegar a 10 perguntas sem
 * repetir o enunciado no nível iniciante.
 *
 * No nível 3 entram as perguntas previstas no spec: notas do acorde, o vii°
 * diminuto e a enarmonia de F#/Gb.
 *
 * @param {string[]} keyIds
 * @param {string[]} themes
 * @param {number} level
 * @returns {Array<object>}
 */
function buildQuestionSpecs(keyIds, themes, level) {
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

  if (level !== 3) return specs;

  for (const keyId of keyIds) {
    if (themes.includes("campos")) {
      for (const mode of ["major", "minor"]) {
        for (let degree = 1; degree <= 7; degree += 1) {
          specs.push({ keyId, theme: "campos", mode, degree, kind: "notes" });
        }
      }
    }

    if (themes.includes("qualidades")) {
      specs.push({ keyId, theme: "qualidades", degree: 7, kind: "notes" });
    }

    if (keyId === "F#/Gb") {
      if (themes.includes("armaduras")) {
        specs.push({ keyId, theme: "armaduras", kind: "enharmonic" });
      }
      if (themes.includes("relativas")) {
        specs.push({ keyId, theme: "relativas", kind: "enharmonic" });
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
 * Sorteia o quiz misto em rodadas, uma pergunta por tema.
 *
 * Sem isso, o tema com mais combinações (Campos tem 14 por tonalidade)
 * dominaria o desafio do dia e a promessa "mistura todos os temas" ficaria
 * falsa. Cada rodada embaralha a ordem dos temas, então a mistura continua
 * variando.
 *
 * @param {Record<string, Array<object>>} decks
 * @param {number} count
 * @param {() => number} rng
 * @returns {Array<object>}
 */
function drawMixedSpecs(decks, count, rng) {
  const themes = Object.keys(decks).filter((theme) => decks[theme].length > 0);
  if (themes.length === 0) return [];

  const shuffled = Object.fromEntries(
    themes.map((theme) => [theme, shuffle(decks[theme], rng)]),
  );
  const drawn = [];
  let round = 0;

  while (drawn.length < count) {
    for (const theme of shuffle(themes, rng)) {
      if (drawn.length === count) break;

      if (round >= shuffled[theme].length) {
        shuffled[theme] = shuffle(decks[theme], rng);
      }

      drawn.push(shuffled[theme][round]);
    }

    round += 1;
  }

  return drawn;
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

function buildArmaduras({
  position,
  names,
  spelling,
  level = 2,
  direction = 0,
  kind,
}) {
  const type = accidentalType(position, spelling);
  const answer = getAccidentalLabel(position.accidentals, type);

  if (kind === "enharmonic") {
    const flat = getPositionNames(position, "flat");

    return {
      prompt: `F# e Gb soam igual. Quantos acidentes tem a armação de ${flat.major} maior?`,
      answer: getAccidentalLabel(position.accidentals, "flat"),
      candidates: countCandidates(position.accidentals, "flat", level),
      explanation:
        "F# maior tem 6 sustenidos e Gb maior tem 6 bemóis: são a mesma altura escrita de duas formas.",
    };
  }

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
      candidates: circleCandidates(position.id, level, [position.id], "major", spelling),
      explanation,
    };
  }

  return {
    prompt: `Quantos acidentes tem ${names.major} maior?`,
    answer,
    candidates: countCandidates(position.accidentals, type, level),
    explanation,
  };
}

function buildRelativas({
  position,
  names,
  spelling,
  level = 2,
  direction = 0,
  kind,
}) {
  if (kind === "enharmonic") {
    const flat = getPositionNames(position, "flat");

    return {
      prompt: `F# e Gb soam igual. Qual é a relativa menor de ${flat.major} maior?`,
      answer: flat.minor,
      candidates: circleCandidates(position.id, level, [position.id], "minor", "flat"),
      explanation: `Gb maior tem 6 bemóis; sua relativa menor é ${flat.minor}. F# e Gb têm a mesma altura, mas não a mesma armação.`,
    };
  }

  if (direction === 1) {
    return {
      prompt: `Qual é a relativa maior de ${names.minor} menor?`,
      answer: names.major,
      candidates: circleCandidates(position.id, level, [position.id], "major", spelling),
      explanation: `A relativa maior de ${names.minor} menor é ${names.major}; as duas compartilham a mesma armação.`,
    };
  }

  return {
    prompt: `Qual é a relativa menor de ${names.major} maior?`,
    answer: names.minor,
    candidates: circleCandidates(position.id, level, [position.id], "minor", spelling),
    explanation: `A relativa menor de ${names.major} maior é ${names.minor}; as duas compartilham a mesma armação.`,
  };
}

function buildQuintas({ position, names, spelling, level = 2, direction = 0 }) {
  const index = CIRCLE_OF_FIFTHS.findIndex((entry) => entry.id === position.id);
  const targetIndex =
    direction === 1
      ? (index - 1 + CIRCLE_OF_FIFTHS.length) % CIRCLE_OF_FIFTHS.length
      : (index + 1) % CIRCLE_OF_FIFTHS.length;
  const target = CIRCLE_OF_FIFTHS[targetIndex];
  const targetNames = getPositionNames(target, spelling);

  // A tonalidade da pergunta nunca entra como opção: oferecer "C" em
  // "vem depois de C" confunde mais do que ajuda.
  const candidates = circleCandidates(
    target.id,
    level,
    [target.id, position.id],
    "major",
    spelling,
  );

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

function buildCampos({ names, mode = "major", degree = 1, level = 2, kind }) {
  const tonic = mode === "major" ? names.major : names.minor;
  const field = buildHarmonicField(tonic, mode);
  const chord = field[degree - 1];
  const modeLabel = mode === "major" ? "maior" : "menor natural";

  if (kind === "notes") {
    return {
      prompt: `Quais notas formam o acorde de grau ${chord.roman} em ${tonic} ${modeLabel}?`,
      answer: chord.notes.join(", "),
      candidates: degreeCandidates(
        field,
        chord.degree,
        level,
        (entry) => entry.notes.join(", "),
      ),
      explanation: `Em ${tonic} ${modeLabel}, o grau ${chord.roman} é ${chord.symbol}, formado por ${chord.notes.join(", ")}.`,
    };
  }

  return {
    prompt: `Qual é o acorde do grau ${chord.roman} em ${tonic} ${modeLabel}?`,
    answer: chord.symbol,
    candidates: degreeCandidates(field, chord.degree, level, (entry) => entry.symbol),
    explanation: `Em ${tonic} ${modeLabel}, o grau ${chord.roman} é ${chord.symbol}, formado por ${chord.notes.join(", ")}.`,
  };
}

function buildQualidades({ names, degree = 1, level = 2, kind }) {
  const field = buildHarmonicField(names.major, "major");

  if (kind === "notes") {
    const chord = field[6];

    return {
      prompt: `O grau vii° de ${names.major} maior é diminuto. Quais notas formam esse acorde?`,
      answer: chord.notes.join(", "),
      candidates: degreeCandidates(
        field,
        chord.degree,
        level,
        (entry) => entry.notes.join(", "),
      ),
      explanation: `O vii° de ${names.major} maior é ${chord.symbol}, com as notas ${chord.notes.join(", ")}; entre a fundamental e a quinta há 6 semitons.`,
    };
  }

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
  const fixedTheme = ALL_THEMES.includes(theme) ? theme : null;
  const themes = fixedTheme ? [fixedTheme] : availableThemes;
  const total = Math.max(0, Math.round(Number(count) || 0));

  const specs = buildQuestionSpecs(keyIds, themes, numericLevel);
  const plans = fixedTheme
    ? drawSpecs(specs, total, rng)
    : drawMixedSpecs(
        Object.fromEntries(
          themes.map((entry) => [
            entry,
            buildQuestionSpecs(keyIds, [entry], numericLevel),
          ]),
        ),
        total,
        rng,
      );

  return plans.map((spec, index) => {
    const position = CIRCLE_OF_FIFTHS.find((item) => item.id === spec.keyId);
    const { names, spelling } = resolveNames(position, rng);

    const built = BUILDERS[spec.theme]({
      position,
      names,
      spelling,
      level: numericLevel,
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

/**
 * Monta uma rodada a partir de um plano de assuntos.
 *
 * Cada entrada vira uma chamada ao gerador com semente própria, então a mesma
 * semente do dia reproduz exatamente as mesmas perguntas. O plano vazio
 * devolve uma rodada vazia.
 *
 * @param {{ plan?: Array<{ theme: string, level: 1|2|3, count: number }>, seed?: string }} [input]
 * @returns {object[]}
 */
export function createAdaptiveQuiz({ plan = [], seed = "quiz" } = {}) {
  if (!Array.isArray(plan)) return [];

  return plan.flatMap((entry, index) =>
    createQuiz({
      theme: entry.theme,
      level: entry.level,
      count: entry.count,
      seed: `${seed}:${index}:${entry.theme}`,
    }),
  );
}
