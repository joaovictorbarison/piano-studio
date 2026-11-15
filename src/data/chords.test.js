import test from "node:test";
import assert from "node:assert/strict";

import { NOTE_TO_PC } from "./theory.js";
import {
  CHORD_TYPES,
  buildChord,
  chordSymbol,
  getChordType,
  listChordFamilies,
} from "./chords.js";

test("a tabela tem ids únicos e campos obrigatórios", () => {
  const ids = new Set();
  const familias = new Set([
    "tríade", "sétima", "sexta", "extensão", "suspenso", "adicionado", "alterado",
  ]);

  for (const type of CHORD_TYPES) {
    assert.ok(type.id, "todo tipo precisa de id");
    assert.equal(ids.has(type.id), false, `id repetido: ${type.id}`);
    ids.add(type.id);
    assert.ok(type.symbol !== undefined);
    assert.ok(type.label.trim().length > 0);
    assert.ok(familias.has(type.family), `família inválida: ${type.family}`);
    assert.ok(Array.isArray(type.semitones) && type.semitones.length >= 3);
    assert.equal(type.semitones[0], 0);
  }
});

test("a tabela cobre a taxonomia do pianochord", () => {
  const ids = CHORD_TYPES.map((type) => type.id);
  for (const esperado of [
    "maj", "min", "dim", "aug", "dom7", "maj7", "min7", "mM7", "dim7",
    "m7b5", "aug7", "maj6", "min6", "6/9", "dom9", "maj9", "min9", "dom11",
    "dom13", "maj13", "min13", "m11", "sus2", "sus4", "7sus4", "add2",
    "add9", "add11", "7b5", "7#5", "7b9", "7#9", "7#11", "13b9",
  ]) {
    assert.ok(ids.includes(esperado), `falta o tipo: ${esperado}`);
  }
});

test("buildChord monta a tríade maior de Dó", () => {
  assert.deepEqual(buildChord("C", "maj"), {
    symbol: "C",
    notes: ["C", "E", "G"],
    quality: "Maior",
    semitones: [0, 4, 7],
  });
});

test("buildChord monta a tríade menor com bemol", () => {
  const chord = buildChord("C", "min");
  assert.equal(chord.symbol, "Cm");
  assert.deepEqual(chord.notes, ["C", "Eb", "G"]);
});

test("buildChord respeita a grafia da raiz", () => {
  assert.deepEqual(buildChord("F#", "maj").notes, ["F#", "A#", "C#"]);
  assert.deepEqual(buildChord("Gb", "maj").notes, ["Gb", "Bb", "Db"]);
  assert.deepEqual(buildChord("Bb", "maj").notes, ["Bb", "D", "F"]);
  assert.deepEqual(buildChord("Db", "maj").notes, ["Db", "F", "Ab"]);
});

test("buildChord monta sétimas, suspensos e alterados", () => {
  assert.deepEqual(buildChord("C", "dom7").notes, ["C", "E", "G", "Bb"]);
  assert.equal(buildChord("C", "dom7").symbol, "C7");
  assert.deepEqual(buildChord("C", "maj7").notes, ["C", "E", "G", "B"]);
  assert.deepEqual(buildChord("C", "min7").notes, ["C", "Eb", "G", "Bb"]);
  assert.deepEqual(buildChord("C", "m7b5").notes, ["C", "Eb", "Gb", "Bb"]);
  assert.equal(buildChord("C", "m7b5").symbol, "Cm7b5");
  assert.deepEqual(buildChord("C", "dim7").notes, ["C", "Eb", "Gb", "Bbb"]);
  assert.deepEqual(buildChord("C", "sus2").notes, ["C", "D", "G"]);
  assert.deepEqual(buildChord("C", "sus4").notes, ["C", "F", "G"]);
  assert.deepEqual(buildChord("C", "7#9").notes, ["C", "E", "G", "Bb", "D#"]);
  assert.deepEqual(buildChord("C", "add9").notes, ["C", "E", "G", "D"]);
});

test("buildChord é correto para as 12 raízes e todos os tipos", () => {
  const roots = ["C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B"];
  for (const root of roots) {
    for (const type of CHORD_TYPES) {
      const chord = buildChord(root, type.id);
      assert.ok(chord, `${root} ${type.id}`);
      assert.equal(chord.notes.length, type.semitones.length);
      assert.equal(chord.symbol, `${root}${type.symbol}`);
      const pcs = chord.notes.map((n) => NOTE_TO_PC[n]);
      const esperado = type.semitones.map((s) => (((NOTE_TO_PC[root] + s) % 12) + 12) % 12);
      assert.deepEqual(pcs, esperado, `${root} ${type.id}`);
    }
  }
});

test("buildChord devolve null para tipo ou raiz desconhecida", () => {
  assert.equal(buildChord("C", "nao-existe"), null);
  assert.equal(buildChord("H", "maj"), null);
  assert.equal(buildChord("", "maj"), null);
});

test("chordSymbol monta o símbolo", () => {
  assert.equal(chordSymbol("C", "maj"), "C");
  assert.equal(chordSymbol("A", "min7"), "Am7");
  assert.equal(chordSymbol("F#", "maj7"), "F#maj7");
  assert.equal(chordSymbol("C", "nao-existe"), null);
});

test("getChordType e listChordFamilies", () => {
  assert.equal(getChordType("maj").label, "Maior");
  assert.equal(getChordType("nao-existe"), null);
  const families = listChordFamilies();
  for (const familia of ["tríade", "sétima", "sexta", "extensão", "suspenso", "adicionado", "alterado"]) {
    assert.ok(families.includes(familia), `falta a família: ${familia}`);
  }
});
