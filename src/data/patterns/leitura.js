/**
 * Padrões de leitura: solfejo rítmico e leitura nas duas claves.
 *
 * Cada um espelha um exercício do catálogo: o aluno abre a rotina, vê o que
 * o exercício pede e ouve o exemplo. Tudo em Dó, nível iniciante.
 *
 * Dados puros: nenhuma função toca som nem desenha.
 */

/** Campos comuns: 4/4, semicolcheias, 4 compassos, Dó maior. */
const BASE = {
  timeSignature: "4/4",
  stepsPerBeat: 4,
  bars: 4,
  swing: 0,
  bpm: 80,
  tonic: "C",
  mode: "major",
  level: "iniciante",
  grooveId: null,
  tags: ["leitura"],
};

/**
 * Solfejo rítmico: semínimas, colcheias e síncopa, tudo na mesma altura
 * (Dó4) — nenhum conflito de alturas, o foco é o pulso.
 */
const RITMO = {
  ...BASE,
  id: "lei-ritmo",
  title: "Solfejo rítmico",
  description: "Solfejo rítmico: semínimas, colcheias e síncopa em Dó.",
  voices: [
    {
      hand: "right",
      notes: [
        // Compasso 1: semínimas
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [60], vel: 0.7 },
        { step: 8, dur: 4, midi: [60], vel: 0.7 },
        { step: 12, dur: 4, midi: [60], vel: 0.7 },
        // Compasso 2: colcheias
        { step: 16, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 18, dur: 2, midi: [60], vel: 0.7 },
        { step: 20, dur: 2, midi: [60], vel: 0.7 },
        { step: 22, dur: 2, midi: [60], vel: 0.7 },
        { step: 24, dur: 2, midi: [60], vel: 0.7 },
        { step: 26, dur: 2, midi: [60], vel: 0.7 },
        { step: 28, dur: 2, midi: [60], vel: 0.7 },
        { step: 30, dur: 2, midi: [60], vel: 0.7 },
        // Compasso 3: síncopa
        { step: 32, dur: 2, midi: [60], vel: 0.8, accent: true },
        { step: 34, dur: 2, midi: [60], vel: 0.7 },
        { step: 36, dur: 4, midi: [60], vel: 0.7 },
        { step: 40, dur: 2, midi: [60], vel: 0.7 },
        { step: 42, dur: 2, midi: [60], vel: 0.7 },
        { step: 44, dur: 4, midi: [60], vel: 0.7 },
        // Compasso 4: fim cadenciado
        { step: 48, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 52, dur: 2, midi: [60], vel: 0.7 },
        { step: 54, dur: 2, midi: [60], vel: 0.7 },
        { step: 56, dur: 4, midi: [60], vel: 0.8 },
      ],
    },
  ],
  chords: [],
};

/**
 * Leitura nas duas claves: Dó maior em ambas as claves — a mão direita
 * toca o agudo nos compassos 1–2 e a mão esquerda (clave de fá) nos compassos 3–4.
 */
const CLAVES = {
  ...BASE,
  id: "lei-claves",
  title: "Leitura nas duas claves",
  description: "Alterne mão direita (compassos 1–2) e esquerda (3–4, oitava abaixo).",
  voices: [
    {
      hand: "right",
      notes: [
        // Clave de sol
        { step: 0, dur: 4, midi: [60], vel: 0.8, accent: true },
        { step: 4, dur: 4, midi: [62], vel: 0.7 },
        { step: 8, dur: 4, midi: [64], vel: 0.7 },
        { step: 12, dur: 4, midi: [65], vel: 0.7 },
        { step: 16, dur: 4, midi: [67], vel: 0.8, accent: true },
        { step: 20, dur: 4, midi: [69], vel: 0.7 },
        { step: 24, dur: 4, midi: [71], vel: 0.7 },
        { step: 28, dur: 4, midi: [72], vel: 0.7 },
      ],
    },
    {
      hand: "left",
      notes: [
        // Clave de fá — a mesma escala uma oitava abaixo, na mão esquerda
        { step: 32, dur: 4, midi: [48], vel: 0.8, accent: true },
        { step: 36, dur: 4, midi: [50], vel: 0.7 },
        { step: 40, dur: 4, midi: [52], vel: 0.7 },
        { step: 44, dur: 4, midi: [53], vel: 0.7 },
        { step: 48, dur: 4, midi: [55], vel: 0.8, accent: true },
        { step: 52, dur: 4, midi: [57], vel: 0.7 },
        { step: 56, dur: 4, midi: [59], vel: 0.7 },
        { step: 60, dur: 4, midi: [60], vel: 0.8 },
      ],
    },
  ],
  chords: [],
};

/**
 * Padrões de leitura, prontos para o catálogo.
 *
 * @type {Array<import("../../lib/pattern.js").Pattern>}
 */
export const LEITURA_PATTERNS = [RITMO, CLAVES];
