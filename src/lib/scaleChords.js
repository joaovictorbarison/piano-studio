/**
 * Escalas e acordes no teclado visual (F3-07).
 *
 * Funções puras que traduzem a teoria do app (ciclo, escala maior/menor,
 * campo harmônico) em listas de alturas MIDI para o teclado acender.
 * Nada de estado, nada de DOM — o componente só consome os números.
 */

import {
  MAJOR_SCALES,
  MINOR_SCALES,
  NOTE_TO_PC,
  buildHarmonicField,
} from "../data/theory.js";

/**
 * As teclas a acender no teclado, em qualquer extensão de oitavas.
 *
 * @param {string} tonic
 * @param {"major"|"minor"} [mode]
 * @param {number} [startMidi]
 * @param {number} [octaves]
 * @returns {number[]}
 */
export function highlightScaleMidis(tonic, mode = "major", startMidi = 60, octaves = 2) {
  const pcs = scalePcs(tonic, mode);
  if (!pcs.length) return [];

  const midis = [];
  const end = startMidi + octaves * 12;

  for (let midi = startMidi; midi < end; midi += 1) {
    if (pcs.includes(midi % 12)) midis.push(midi);
  }

  return midis;
}

/** Os pitch classes da escala (0–11), na ordem. */
export function scalePcs(tonic, mode = "major") {
  const table = mode === "minor" ? MINOR_SCALES : MAJOR_SCALES;
  const scale = table[tonic];
  if (!scale) return [];

  return scale.map((note) => NOTE_TO_PC[note]);
}

/** Nomes das notas da escala, na ordem. */
export function scaleNoteNames(tonic, mode = "major") {
  const table = mode === "minor" ? MINOR_SCALES : MAJOR_SCALES;
  return table[tonic] ?? [];
}

/**
 * O acorde (tríade) de um grau do campo harmônico.
 *
 * @returns {{ roman: string, symbol: string, quality: string, notes: string[], pcs: number[] }|null}
 */
export function chordOfDegree(tonic, mode = "major", degree = 1) {
  const field = buildHarmonicField(tonic, mode);
  const entry = field.find((item) => item.degree === degree);
  if (!entry) return null;

  return {
    ...entry,
    pcs: entry.notes.map((note) => NOTE_TO_PC[note]),
  };
}

/**
 * As teclas a acender para o acorde de um grau, em qualquer extensão.
 *
 * @param {string} tonic
 * @param {"major"|"minor"} [mode]
 * @param {number} [degree]
 * @param {number} [startMidi]
 * @param {number} [octaves]
 * @returns {number[]}
 */
export function highlightChordMidis(tonic, mode = "major", degree = 1, startMidi = 60, octaves = 2) {
  const chord = chordOfDegree(tonic, mode, degree);
  if (!chord) return [];

  const midis = [];
  const end = startMidi + octaves * 12;

  for (let midi = startMidi; midi < end; midi += 1) {
    if (chord.pcs.includes(midi % 12)) midis.push(midi);
  }

  return midis;
}
