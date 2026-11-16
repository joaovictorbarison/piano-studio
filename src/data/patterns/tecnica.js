/**
 * Padrões de técnica do piloto (exercícios → partitura tocável).
 *
 * Cada um espelha um exercício do catálogo: o aluno abre a rotina, vê o
 * que o exercício pede em 4 compassos e ouve o exemplo com o sintetizador
 * do app. Tudo em Dó maior, andamento 80 — depois o exemplo pode nascer
 * em outras tonalidades.
 *
 * Dados puros: nenhuma função toca som nem desenha.
 */

/** Campos comuns a todos: 4/4, semicolcheia, 4 compassos, Dó maior. */
const BASE = {
  timeSignature: "4/4",
  stepsPerBeat: 4,
  bars: 4,
  swing: 0,
  bpm: 80,
  tonic: "C",
  mode: "major",
  level: "intermediario",
  grooveId: null,
  tags: ["tecnica"],
};

const ARPEJO_TRIADE = {
  ...BASE,
  id: "tec-arpejo",
  title: "Arpejo de tríade (Dó maior)",
  description:
    "Tônica, terça e quinta, subindo duas oitavas e voltando, em semínimas.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [64], vel: 0.8 },
        { step: 8, dur: 4, midi: [67], vel: 0.8 },
        { step: 12, dur: 4, midi: [72], vel: 0.8 },
        { step: 16, dur: 4, midi: [76], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [79], vel: 0.8 },
        { step: 24, dur: 4, midi: [84], vel: 0.8 },
        { step: 28, dur: 4, midi: [79], vel: 0.8 },
        { step: 32, dur: 4, midi: [76], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [72], vel: 0.8 },
        { step: 40, dur: 4, midi: [67], vel: 0.8 },
        { step: 44, dur: 4, midi: [64], vel: 0.8 },
        { step: 48, dur: 16, midi: [60], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "C" }],
};

const ACORDES_QUEBRADOS = {
  ...BASE,
  id: "tec-acordes-quebrados",
  title: "Acordes quebrados (I–IV–V–I)",
  description:
    "A tríade tocada nota a nota em colcheias: mão em arco, polegar leve.",
  voices: [
    {
      hand: "right",
      notes: [
        // I (C): Dó Mi Sol Mi Sol Mi
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [64], vel: 0.7 },
        { step: 4, dur: 2, midi: [67], vel: 0.7 },
        { step: 6, dur: 2, midi: [64], vel: 0.7 },
        { step: 8, dur: 2, midi: [67], vel: 0.7 },
        { step: 10, dur: 2, midi: [64], vel: 0.7 },
        // IV (F): Fá Lá Dó Lá Dó Lá
        { step: 16, dur: 2, midi: [65], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [69], vel: 0.7 },
        { step: 20, dur: 2, midi: [72], vel: 0.7 },
        { step: 22, dur: 2, midi: [69], vel: 0.7 },
        { step: 24, dur: 2, midi: [72], vel: 0.7 },
        { step: 26, dur: 2, midi: [69], vel: 0.7 },
        // V (G): Sol Si Ré Si Ré Si
        { step: 32, dur: 2, midi: [67], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [71], vel: 0.7 },
        { step: 36, dur: 2, midi: [74], vel: 0.7 },
        { step: 38, dur: 2, midi: [71], vel: 0.7 },
        { step: 40, dur: 2, midi: [74], vel: 0.7 },
        { step: 42, dur: 2, midi: [71], vel: 0.7 },
        // I: acorde final em bloco
        { step: 48, dur: 12, midi: [60, 64, 67], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "F" },
    { step: 32, dur: 16, symbol: "G" },
    { step: 48, dur: 16, symbol: "C" },
  ],
};

const DEDILHADO_TRIADES = {
  ...BASE,
  id: "tec-dedilhado-triades",
  title: "Dedilhado de tríades (1–3–5)",
  description:
    "Dedo 1, 3 e 5 em tríades maiores: mão em arco, sem esforço.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [64], vel: 0.8 },
        { step: 8, dur: 4, midi: [67], vel: 0.8 },
        { step: 16, dur: 4, midi: [65], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [69], vel: 0.8 },
        { step: 24, dur: 4, midi: [72], vel: 0.8 },
        { step: 32, dur: 4, midi: [67], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [71], vel: 0.8 },
        { step: 40, dur: 4, midi: [74], vel: 0.8 },
        { step: 48, dur: 16, midi: [60, 64, 67], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "F" },
    { step: 32, dur: 16, symbol: "G" },
    { step: 48, dur: 16, symbol: "C" },
  ],
};

const BAIXO_ALBERTI = {
  ...BASE,
  id: "tec-baixo-alberti",
  title: "Baixo de Alberti (raiz–quinta–terça–quinta)",
  description:
    "O acompanhamento clássico: baixo, quinta, terça, quinta — na mão esquerda.",
  voices: [
    {
      hand: "left",
      notes: [
        // I (C): Dó Sol Mi Sol ×2
        { step: 0, dur: 2, midi: [48], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [55], vel: 0.6 },
        { step: 4, dur: 2, midi: [52], vel: 0.6 },
        { step: 6, dur: 2, midi: [55], vel: 0.6 },
        { step: 8, dur: 2, midi: [48], vel: 0.7 },
        { step: 10, dur: 2, midi: [55], vel: 0.6 },
        { step: 12, dur: 2, midi: [52], vel: 0.6 },
        { step: 14, dur: 2, midi: [55], vel: 0.6 },
        // I (C) de novo
        { step: 16, dur: 2, midi: [48], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [55], vel: 0.6 },
        { step: 20, dur: 2, midi: [52], vel: 0.6 },
        { step: 22, dur: 2, midi: [55], vel: 0.6 },
        { step: 24, dur: 2, midi: [48], vel: 0.7 },
        { step: 26, dur: 2, midi: [55], vel: 0.6 },
        { step: 28, dur: 2, midi: [52], vel: 0.6 },
        { step: 30, dur: 2, midi: [55], vel: 0.6 },
        // IV (F): Fá Dó Lá Dó ×2
        { step: 32, dur: 2, midi: [41], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [48], vel: 0.6 },
        { step: 36, dur: 2, midi: [45], vel: 0.6 },
        { step: 38, dur: 2, midi: [48], vel: 0.6 },
        { step: 40, dur: 2, midi: [41], vel: 0.7 },
        { step: 42, dur: 2, midi: [48], vel: 0.6 },
        { step: 44, dur: 2, midi: [45], vel: 0.6 },
        { step: 46, dur: 2, midi: [48], vel: 0.6 },
        // V (G): Sol Ré Si Ré ×2
        { step: 48, dur: 2, midi: [43], vel: 0.8, accent: true },
        { step: 50, dur: 2, midi: [50], vel: 0.6 },
        { step: 52, dur: 2, midi: [47], vel: 0.6 },
        { step: 54, dur: 2, midi: [50], vel: 0.6 },
        { step: 56, dur: 2, midi: [43], vel: 0.7 },
        { step: 58, dur: 2, midi: [50], vel: 0.6 },
        { step: 60, dur: 2, midi: [47], vel: 0.6 },
        { step: 62, dur: 2, midi: [50], vel: 0.6 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "C" },
    { step: 32, dur: 16, symbol: "F" },
    { step: 48, dur: 16, symbol: "G" },
  ],
};

const ARPEJO_SETIMA = {
  ...BASE,
  id: "tec-arpejo-setima",
  title: "Arpejo de sétima maior (Cmaj7)",
  description:
    "Tônica, terça, quinta e sétima maior, subindo e voltando em semínimas.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [64], vel: 0.8 },
        { step: 8, dur: 4, midi: [67], vel: 0.8 },
        { step: 12, dur: 4, midi: [71], vel: 0.8 },
        { step: 16, dur: 4, midi: [72], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [76], vel: 0.8 },
        { step: 24, dur: 4, midi: [79], vel: 0.8 },
        { step: 28, dur: 4, midi: [83], vel: 0.8 },
        { step: 32, dur: 4, midi: [79], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [76], vel: 0.8 },
        { step: 40, dur: 4, midi: [72], vel: 0.8 },
        { step: 44, dur: 4, midi: [67], vel: 0.8 },
        { step: 48, dur: 16, midi: [60], vel: 0.9, accent: true },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "Cmaj7" }],
};

/**
 * Os cinco padrões de técnica, prontos para o catálogo.
 *
 * @type {Array<import("../../lib/pattern.js").Pattern>}
 */
export const TECNICA_PATTERNS = [
  ARPEJO_TRIADE,
  ACORDES_QUEBRADOS,
  DEDILHADO_TRIADES,
  BAIXO_ALBERTI,
  ARPEJO_SETIMA,
];
