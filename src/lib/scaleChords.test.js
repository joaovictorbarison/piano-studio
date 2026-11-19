import test from "node:test";
import assert from "node:assert/strict";

import {
  chordOfDegree,
  highlightChordMidis,
  highlightScaleMidis,
  scaleNoteNames,
  scalePcs,
} from "./scaleChords.js";

test("escala maior de C: nomes e pcs", () => {
  assert.deepEqual(scaleNoteNames("C", "major"), ["C", "D", "E", "F", "G", "A", "B"]);
  assert.deepEqual(scalePcs("C", "major"), [0, 2, 4, 5, 7, 9, 11]);
});

test("escala menor natural de A: nomes e pcs", () => {
  assert.deepEqual(scaleNoteNames("A", "minor"), ["A", "B", "C", "D", "E", "F", "G"]);
  assert.deepEqual(scalePcs("A", "minor"), [9, 11, 0, 2, 4, 5, 7]);
});

test("highlightScaleMidis: 2 oitavas a partir de C4", () => {
  assert.deepEqual(
    highlightScaleMidis("C", "major", 60, 2),
    [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83],
  );
});

test("highlightScaleMidis: respeita a extensão pedida", () => {
  const notes = highlightScaleMidis("G", "major", 60, 1);
  assert.deepEqual(notes, [60, 62, 64, 66, 67, 69, 71]);
});

test("acorde de grau I em C maior: C–E–G (maior)", () => {
  const chord = chordOfDegree("C", "major", 1);
  assert.deepEqual(chord.notes, ["C", "E", "G"]);
  assert.equal(chord.quality, "maior");
  assert.equal(chord.symbol, "C");
});

test("acorde de grau V em A menor: E–G–B (menor, regular)", () => {
  const chord = chordOfDegree("A", "minor", 5);
  assert.deepEqual(chord.notes, ["E", "G", "B"]);
  assert.equal(chord.quality, "menor");
  assert.equal(chord.symbol, "Em");
});

test("acorde de grau VII em C maior é diminuto", () => {
  const chord = chordOfDegree("C", "major", 7);
  assert.deepEqual(chord.notes, ["B", "D", "F"]);
  assert.equal(chord.quality, "diminuto");
  assert.equal(chord.symbol, "B°");
});

test("highlightChordMidis: acende apenas as três notas do acorde", () => {
  assert.deepEqual(highlightChordMidis("C", "major", 1, 60, 1), [60, 64, 67]);
});

test("tonalidade inexistente devolve vazio", () => {
  assert.deepEqual(scaleNoteNames("H", "major"), []);
  assert.deepEqual(scalePcs("H", "major"), []);
  assert.deepEqual(highlightScaleMidis("H", "major", 60, 2), []);
  assert.equal(chordOfDegree("H", "major", 1), null);
});
