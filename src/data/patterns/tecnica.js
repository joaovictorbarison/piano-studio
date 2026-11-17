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
 * Os cinco padrões de técnica do piloto e os onze do ciclo completo.
 *
 * @type {Array<import("../../lib/pattern.js").Pattern>}
 */

const ESCALA_MENOR = {
  ...BASE,
  id: "tec-escala-menor",
  title: "Escala menor (natural e harmônica)",
  level: "basico",
  description: "Natural ascendente e descendente, depois harmônica.",
  voices: [
    {
      hand: "right",
      notes: [
        // Natural: C D Eb F G Ab Bb C5
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [62], vel: 0.7 },
        { step: 4, dur: 2, midi: [63], vel: 0.7 },
        { step: 6, dur: 2, midi: [65], vel: 0.7 },
        { step: 8, dur: 2, midi: [67], vel: 0.7 },
        { step: 10, dur: 2, midi: [68], vel: 0.7 },
        { step: 12, dur: 2, midi: [70], vel: 0.7 },
        { step: 14, dur: 2, midi: [72], vel: 0.7 },
        // Natural descendente: C5 Bb Ab G F Eb D C
        { step: 16, dur: 2, midi: [72], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [70], vel: 0.7 },
        { step: 20, dur: 2, midi: [68], vel: 0.7 },
        { step: 22, dur: 2, midi: [67], vel: 0.7 },
        { step: 24, dur: 2, midi: [65], vel: 0.7 },
        { step: 26, dur: 2, midi: [63], vel: 0.7 },
        { step: 28, dur: 2, midi: [62], vel: 0.7 },
        { step: 30, dur: 2, midi: [60], vel: 0.7 },
        // Harmônica ascendente: C D Eb F G Ab B C5
        { step: 32, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [62], vel: 0.7 },
        { step: 36, dur: 2, midi: [63], vel: 0.7 },
        { step: 38, dur: 2, midi: [65], vel: 0.7 },
        { step: 40, dur: 2, midi: [67], vel: 0.7 },
        { step: 42, dur: 2, midi: [68], vel: 0.7 },
        { step: 44, dur: 2, midi: [71], vel: 0.7 },
        { step: 46, dur: 2, midi: [72], vel: 0.7 },
        // Harmônica descendente
        { step: 48, dur: 2, midi: [72], vel: 0.8, accent: true },
        { step: 50, dur: 2, midi: [71], vel: 0.7 },
        { step: 52, dur: 2, midi: [68], vel: 0.7 },
        { step: 54, dur: 2, midi: [67], vel: 0.7 },
        { step: 56, dur: 2, midi: [65], vel: 0.7 },
        { step: 58, dur: 2, midi: [63], vel: 0.7 },
        { step: 60, dur: 2, midi: [62], vel: 0.7 },
        { step: 62, dur: 2, midi: [60], vel: 0.8 },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "Cm" }],
};

const HANON_1 = {
  ...BASE,
  id: "tec-hanon",
  title: "Hanon nº 1 (domínio público)",
  level: "basico",
  description: "Hanon nº 1 — uníssonos em arco, começando devagar.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [64], vel: 0.7 },
        { step: 4, dur: 2, midi: [65], vel: 0.7 },
        { step: 6, dur: 2, midi: [67], vel: 0.7 },
        { step: 8, dur: 2, midi: [69], vel: 0.7 },
        { step: 10, dur: 2, midi: [67], vel: 0.7 },
        { step: 12, dur: 2, midi: [65], vel: 0.7 },
        { step: 14, dur: 2, midi: [64], vel: 0.7 },
        { step: 16, dur: 2, midi: [62], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [65], vel: 0.7 },
        { step: 20, dur: 2, midi: [67], vel: 0.7 },
        { step: 22, dur: 2, midi: [69], vel: 0.7 },
        { step: 24, dur: 2, midi: [71], vel: 0.7 },
        { step: 26, dur: 2, midi: [69], vel: 0.7 },
        { step: 28, dur: 2, midi: [67], vel: 0.7 },
        { step: 30, dur: 2, midi: [65], vel: 0.7 },
        { step: 32, dur: 2, midi: [64], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [67], vel: 0.7 },
        { step: 36, dur: 2, midi: [69], vel: 0.7 },
        { step: 38, dur: 2, midi: [71], vel: 0.7 },
        { step: 40, dur: 2, midi: [72], vel: 0.7 },
        { step: 42, dur: 2, midi: [71], vel: 0.7 },
        { step: 44, dur: 2, midi: [69], vel: 0.7 },
        { step: 46, dur: 2, midi: [67], vel: 0.7 },
        { step: 48, dur: 2, midi: [65], vel: 0.8, accent: true },
        { step: 50, dur: 2, midi: [69], vel: 0.9 },
        { step: 52, dur: 2, midi: [71], vel: 0.8 },
        { step: 54, dur: 2, midi: [72], vel: 0.7 },
        { step: 56, dur: 2, midi: [74], vel: 0.7 },
        { step: 58, dur: 2, midi: [72], vel: 0.7 },
        { step: 60, dur: 2, midi: [71], vel: 0.7 },
        { step: 62, dur: 2, midi: [69], vel: 0.7 },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "C" }],
};

const CZERNY_1 = {
  ...BASE,
  id: "tec-czerny",
  title: "Czerny — estudo de agilidade (P.D.)",
  description: "Motif czerniano em Dó: escalas em colcheias com arpejo.",
  level: "basico",
  voices: [
    {
      hand: "right",
      notes: [
        // Bar 1: run ascendente
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [62], vel: 0.7 },
        { step: 4, dur: 2, midi: [64], vel: 0.7 },
        { step: 6, dur: 2, midi: [65], vel: 0.7 },
        { step: 8, dur: 2, midi: [67], vel: 0.7 },
        { step: 10, dur: 2, midi: [65], vel: 0.7 },
        { step: 12, dur: 2, midi: [64], vel: 0.7 },
        { step: 14, dur: 2, midi: [62], vel: 0.7 },
        // Bar 2: continuando a subida
        { step: 16, dur: 2, midi: [64], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [65], vel: 0.7 },
        { step: 20, dur: 2, midi: [67], vel: 0.7 },
        { step: 22, dur: 2, midi: [69], vel: 0.7 },
        { step: 24, dur: 2, midi: [71], vel: 0.7 },
        { step: 26, dur: 2, midi: [69], vel: 0.7 },
        { step: 28, dur: 2, midi: [67], vel: 0.7 },
        { step: 30, dur: 2, midi: [65], vel: 0.7 },
        // Bar 3: a descida cadenciosa
        { step: 32, dur: 2, midi: [67], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [69], vel: 0.7 },
        { step: 36, dur: 2, midi: [71], vel: 0.7 },
        { step: 38, dur: 2, midi: [72], vel: 0.7 },
        { step: 40, dur: 2, midi: [74], vel: 0.7 },
        { step: 42, dur: 2, midi: [72], vel: 0.7 },
        { step: 44, dur: 2, midi: [71], vel: 0.7 },
        { step: 46, dur: 2, midi: [69], vel: 0.7 },
        // Bar 4: volta ao Dó
        { step: 48, dur: 2, midi: [67], vel: 0.8, accent: true },
        { step: 50, dur: 2, midi: [65], vel: 0.7 },
        { step: 52, dur: 2, midi: [64], vel: 0.7 },
        { step: 54, dur: 2, midi: [62], vel: 0.7 },
        { step: 56, dur: 2, midi: [60], vel: 0.7 },
        { step: 58, dur: 2, midi: [62], vel: 0.7 },
        { step: 60, dur: 2, midi: [64], vel: 0.7 },
        { step: 62, dur: 2, midi: [65], vel: 0.7 },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "C" }],
};

const CROMATICA = {
  ...BASE,
  id: "tec-cromatica",
  title: "Escala cromática (2 oitavas)",
  level: "basico",
  description: "Caminhada cromática ascendente e descendente.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [61], vel: 0.7 },
        { step: 4, dur: 2, midi: [62], vel: 0.7 },
        { step: 6, dur: 2, midi: [63], vel: 0.7 },
        { step: 8, dur: 2, midi: [64], vel: 0.7 },
        { step: 10, dur: 2, midi: [65], vel: 0.7 },
        { step: 12, dur: 2, midi: [66], vel: 0.7 },
        { step: 14, dur: 2, midi: [67], vel: 0.7 },
        { step: 16, dur: 2, midi: [68], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [69], vel: 0.7 },
        { step: 20, dur: 2, midi: [70], vel: 0.7 },
        { step: 22, dur: 2, midi: [71], vel: 0.7 },
        { step: 24, dur: 2, midi: [72], vel: 0.7 },
        { step: 26, dur: 2, midi: [73], vel: 0.7 },
        { step: 28, dur: 2, midi: [74], vel: 0.7 },
        { step: 30, dur: 2, midi: [75], vel: 0.7 },
        { step: 32, dur: 2, midi: [76], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [77], vel: 0.7 },
        { step: 36, dur: 2, midi: [78], vel: 0.7 },
        { step: 38, dur: 2, midi: [79], vel: 0.7 },
        { step: 40, dur: 2, midi: [80], vel: 0.7 },
        { step: 42, dur: 2, midi: [81], vel: 0.7 },
        { step: 44, dur: 2, midi: [82], vel: 0.7 },
        { step: 46, dur: 2, midi: [83], vel: 0.7 },
        { step: 48, dur: 2, midi: [84], vel: 0.8, accent: true },
        { step: 50, dur: 2, midi: [83], vel: 0.7 },
        { step: 52, dur: 2, midi: [82], vel: 0.7 },
        { step: 54, dur: 2, midi: [81], vel: 0.7 },
        { step: 56, dur: 2, midi: [80], vel: 0.7 },
        { step: 58, dur: 2, midi: [79], vel: 0.7 },
        { step: 60, dur: 2, midi: [78], vel: 0.7 },
        { step: 62, dur: 2, midi: [77], vel: 0.7 },
      ],
    },
  ],
  chords: [{ step: 0, dur: 64, symbol: "C" }],
};

const SALTOS = {
  ...BASE,
  id: "tec-saltos",
  title: "Saltos (tríades de Dó, Fá e Sol)",
  level: "basico",
  description: "Saltos de 4ª e 5ª entre as tríades do campo harmônico de Dó.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [67], vel: 0.7 },
        { step: 8, dur: 4, midi: [72], vel: 0.7 },
        { step: 12, dur: 4, midi: [67], vel: 0.7 },
        { step: 16, dur: 4, midi: [65], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [72], vel: 0.7 },
        { step: 24, dur: 4, midi: [77], vel: 0.7 },
        { step: 28, dur: 4, midi: [72], vel: 0.7 },
        { step: 32, dur: 4, midi: [67], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [74], vel: 0.7 },
        { step: 40, dur: 4, midi: [79], vel: 0.7 },
        { step: 44, dur: 4, midi: [74], vel: 0.7 },
        { step: 48, dur: 4, midi: [72], vel: 0.8, accent: true },
        { step: 52, dur: 4, midi: [79], vel: 0.7 },
        { step: 56, dur: 4, midi: [84], vel: 0.8 },
        { step: 60, dur: 4, midi: [79], vel: 0.7 },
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

const VALSA_34 = {
  ...BASE,
  id: "tec-valsa-34",
  title: "Valsa (3/4 em Dó)",
  level: "basico",
  description: "Valsa simples em 3/4: baixo no 1, tríade nos 2 e 3.",
  timeSignature: "3/4",
  voices: [
    {
      hand: "left",
      notes: [
        { step: 0, dur: 4, midi: [48], vel: 0.8, accent: true },
        { step: 12, dur: 4, midi: [53], vel: 0.8, accent: true },
        { step: 24, dur: 4, midi: [55], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [48], vel: 0.8, accent: true },
      ],
    },
    {
      hand: "right",
      notes: [
        { step: 4, dur: 4, midi: [60], vel: 0.7 },
        { step: 4, dur: 4, midi: [64], vel: 0.7 },
        { step: 4, dur: 4, midi: [67], vel: 0.7 },
        { step: 8, dur: 4, midi: [60], vel: 0.7 },
        { step: 8, dur: 4, midi: [64], vel: 0.7 },
        { step: 8, dur: 4, midi: [67], vel: 0.7 },
        { step: 16, dur: 4, midi: [65], vel: 0.7 },
        { step: 16, dur: 4, midi: [69], vel: 0.7 },
        { step: 16, dur: 4, midi: [72], vel: 0.7 },
        { step: 20, dur: 4, midi: [65], vel: 0.7 },
        { step: 20, dur: 4, midi: [69], vel: 0.7 },
        { step: 20, dur: 4, midi: [72], vel: 0.7 },
        { step: 28, dur: 4, midi: [67], vel: 0.7 },
        { step: 28, dur: 4, midi: [71], vel: 0.7 },
        { step: 28, dur: 4, midi: [74], vel: 0.7 },
        { step: 32, dur: 4, midi: [67], vel: 0.7 },
        { step: 32, dur: 4, midi: [71], vel: 0.7 },
        { step: 32, dur: 4, midi: [74], vel: 0.7 },
        { step: 40, dur: 4, midi: [60], vel: 0.7 },
        { step: 40, dur: 4, midi: [64], vel: 0.7 },
        { step: 40, dur: 4, midi: [67], vel: 0.7 },
        { step: 44, dur: 4, midi: [60], vel: 0.7 },
        { step: 44, dur: 4, midi: [64], vel: 0.7 },
        { step: 44, dur: 4, midi: [67], vel: 0.7 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 12, symbol: "C" },
    { step: 12, dur: 12, symbol: "F" },
    { step: 24, dur: 12, symbol: "G" },
    { step: 36, dur: 12, symbol: "C" },
  ],
};

const VOICE_LEADING = {
  ...BASE,
  id: "tec-voice-leading",
  title: "Voice leading: C–Fmaj7–G7–C",
  description: "C–Fmaj7–G7–C com o menor número de movimentos.",
  level: "intermediario",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 16, midi: [60], vel: 0.8, accent: true },
        { step: 0, dur: 16, midi: [64], vel: 0.7 },
        { step: 0, dur: 16, midi: [67], vel: 0.7 },
        { step: 0, dur: 16, midi: [71], vel: 0.7 },
        { step: 16, dur: 16, midi: [65], vel: 0.8, accent: true },
        { step: 16, dur: 16, midi: [64], vel: 0.7 },
        { step: 16, dur: 16, midi: [69], vel: 0.7 },
        { step: 16, dur: 16, midi: [60], vel: 0.7 },
        { step: 32, dur: 16, midi: [59], vel: 0.8, accent: true },
        { step: 32, dur: 16, midi: [62], vel: 0.7 },
        { step: 32, dur: 16, midi: [65], vel: 0.7 },
        { step: 48, dur: 16, midi: [60], vel: 0.8, accent: true },
        { step: 48, dur: 16, midi: [64], vel: 0.7 },
        { step: 48, dur: 16, midi: [67], vel: 0.7 },
        { step: 48, dur: 16, midi: [71], vel: 0.7 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "Fmaj7" },
    { step: 32, dur: 16, symbol: "G7" },
    { step: 48, dur: 16, symbol: "C" },
  ],
};

const SHELL_VOICING = {
  ...BASE,
  id: "tec-shell-voicing",
  title: "Shell voicing (1–3–7)",
  description: "Shell voicing: raiz, terça e sétima; a 5ª fica de fora.",
  level: "intermediario",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 8, midi: [48], vel: 0.8, accent: true },
        { step: 0, dur: 8, midi: [52], vel: 0.7 },
        { step: 0, dur: 8, midi: [58], vel: 0.7 },
        { step: 16, dur: 8, midi: [53], vel: 0.8, accent: true },
        { step: 16, dur: 8, midi: [57], vel: 0.7 },
        { step: 16, dur: 8, midi: [63], vel: 0.7 },
        { step: 32, dur: 8, midi: [55], vel: 0.8, accent: true },
        { step: 32, dur: 8, midi: [59], vel: 0.7 },
        { step: 32, dur: 8, midi: [65], vel: 0.7 },
        { step: 48, dur: 12, midi: [48], vel: 0.8, accent: true },
        { step: 48, dur: 12, midi: [52], vel: 0.7 },
        { step: 48, dur: 12, midi: [58], vel: 0.7 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "C7" },
    { step: 16, dur: 16, symbol: "F7" },
    { step: 32, dur: 16, symbol: "G7" },
    { step: 48, dur: 16, symbol: "C7" },
  ],
};

const ROOTLESS_VOICING = {
  ...BASE,
  id: "tec-rootless-voicing",
  title: "Rootless voicing (3–7–9)",
  description: "ii–V–I em rootless: Dm7 – G7 – Cmaj7.",
  level: "intermediario",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 16, midi: [53], vel: 0.8, accent: true },
        { step: 0, dur: 16, midi: [60], vel: 0.7 },
        { step: 0, dur: 16, midi: [64], vel: 0.7 },
        { step: 16, dur: 16, midi: [59], vel: 0.8, accent: true },
        { step: 16, dur: 16, midi: [65], vel: 0.7 },
        { step: 16, dur: 16, midi: [69], vel: 0.7 },
        { step: 32, dur: 16, midi: [64], vel: 0.8, accent: true },
        { step: 32, dur: 16, midi: [71], vel: 0.7 },
        { step: 32, dur: 16, midi: [74], vel: 0.7 },
        { step: 48, dur: 16, midi: [64], vel: 0.8, accent: true },
        { step: 48, dur: 16, midi: [71], vel: 0.7 },
        { step: 48, dur: 16, midi: [74], vel: 0.7 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 16, symbol: "Dm7" },
    { step: 16, dur: 16, symbol: "G7" },
    { step: 32, dur: 16, symbol: "Cmaj7" },
    { step: 48, dur: 16, symbol: "Cmaj7" },
  ],
};

const ACORDE_QUEBRADO_PEDAL = {
  ...BASE,
  id: "tec-acorde-quebrado-pedal",
  title: "Acorde quebrado com pedal",
  level: "basico",
  description: "Arpejo de tríades com pedal; a mão esquerda segura a fundamental.",
  voices: [
    {
      hand: "left",
      notes: [
        { step: 0, dur: 12, midi: [36], vel: 0.8, accent: true },
        { step: 16, dur: 12, midi: [41], vel: 0.8, accent: true },
        { step: 32, dur: 12, midi: [43], vel: 0.8, accent: true },
        { step: 48, dur: 12, midi: [36], vel: 0.8, accent: true },
      ],
    },
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [60], vel: 0.7 },
        { step: 4, dur: 4, midi: [64], vel: 0.7 },
        { step: 8, dur: 4, midi: [67], vel: 0.7 },
        { step: 12, dur: 4, midi: [72], vel: 0.8 },
        { step: 16, dur: 4, midi: [65], vel: 0.7 },
        { step: 20, dur: 4, midi: [69], vel: 0.7 },
        { step: 24, dur: 4, midi: [72], vel: 0.7 },
        { step: 28, dur: 4, midi: [77], vel: 0.8 },
        { step: 32, dur: 4, midi: [67], vel: 0.7 },
        { step: 36, dur: 4, midi: [71], vel: 0.7 },
        { step: 40, dur: 4, midi: [74], vel: 0.7 },
        { step: 44, dur: 4, midi: [79], vel: 0.8 },
        { step: 48, dur: 4, midi: [60], vel: 0.7 },
        { step: 52, dur: 4, midi: [64], vel: 0.7 },
        { step: 56, dur: 4, midi: [67], vel: 0.7 },
        { step: 60, dur: 4, midi: [72], vel: 0.8 },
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

const PASSING_CHORD = {
  ...BASE,
  id: "tec-passing-chord",
  title: "Passing chord: C–C#dim–Dm–G7–C",
  description: "Acorde cromático de passagem entre duas funções.",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 2, dur: 2, midi: [64], vel: 0.7 },
        { step: 4, dur: 2, midi: [67], vel: 0.7 },
        { step: 6, dur: 2, midi: [72], vel: 0.7 },
        { step: 8, dur: 2, midi: [61], vel: 0.8, accent: true },
        { step: 10, dur: 2, midi: [65], vel: 0.7 },
        { step: 12, dur: 2, midi: [68], vel: 0.7 },
        { step: 14, dur: 2, midi: [71], vel: 0.7 },
        { step: 16, dur: 2, midi: [62], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [65], vel: 0.7 },
        { step: 20, dur: 2, midi: [69], vel: 0.7 },
        { step: 22, dur: 2, midi: [72], vel: 0.7 },
        { step: 24, dur: 2, midi: [67], vel: 0.8, accent: true },
        { step: 26, dur: 2, midi: [71], vel: 0.7 },
        { step: 28, dur: 2, midi: [74], vel: 0.7 },
        { step: 30, dur: 2, midi: [77], vel: 0.7 },
        { step: 32, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [64], vel: 0.7 },
        { step: 36, dur: 2, midi: [67], vel: 0.7 },
        { step: 38, dur: 2, midi: [72], vel: 0.7 },
        { step: 40, dur: 2, midi: [71], vel: 0.7 },
        { step: 42, dur: 2, midi: [67], vel: 0.7 },
        { step: 44, dur: 2, midi: [72], vel: 0.8 },
        { step: 46, dur: 2, midi: [74], vel: 0.7 },
        { step: 48, dur: 4, midi: [72], vel: 0.8, accent: true },
        { step: 52, dur: 4, midi: [71], vel: 0.7 },
        { step: 56, dur: 4, midi: [67], vel: 0.7 },
        { step: 60, dur: 4, midi: [60], vel: 0.8 },
      ],
    },
  ],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C#dim" },
    { step: 16, dur: 8, symbol: "Dm" },
    { step: 24, dur: 8, symbol: "G7" },
    { step: 32, dur: 32, symbol: "C" },
  ],
};

/**
 * Agora onze padrões de técnica (piloto + o ciclo completo).
 */
export const TECNICA_PATTERNS = [
  ARPEJO_TRIADE,
  ACORDES_QUEBRADOS,
  DEDILHADO_TRIADES,
  BAIXO_ALBERTI,
  ARPEJO_SETIMA,
  ESCALA_MENOR,
  HANON_1,
  CZERNY_1,
  CROMATICA,
  SALTOS,
  VALSA_34,
  VOICE_LEADING,
  SHELL_VOICING,
  ROOTLESS_VOICING,
  ACORDE_QUEBRADO_PEDAL,
  PASSING_CHORD,
];
