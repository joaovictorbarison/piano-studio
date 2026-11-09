import test from "node:test";
import assert from "node:assert/strict";

import {
  CIRCLE_OF_FIFTHS,
  buildHarmonicField,
  getAccidentalLabel,
  getPositionNames,
} from "./theory.js";

test("ciclo tem 12 posições na ordem das quintas", () => {
  assert.deepEqual(
    CIRCLE_OF_FIFTHS.map((position) => position.id),
    ["C", "G", "D", "A", "E", "B", "F#/Gb", "Db", "Ab", "Eb", "Bb", "F"],
  );
});

test("getPositionNames alterna F# e Gb", () => {
  const slot = CIRCLE_OF_FIFTHS.find((position) => position.id === "F#/Gb");
  assert.deepEqual(getPositionNames(slot, "sharp"), { major: "F#", minor: "D#" });
  assert.deepEqual(getPositionNames(slot, "flat"), { major: "Gb", minor: "Eb" });
});

test("getAccidentalLabel descreve sustenidos, bemóis e nenhum", () => {
  assert.equal(getAccidentalLabel(0, "natural"), "sem acidentes");
  assert.equal(getAccidentalLabel(1, "sharp"), "1 sustenido: F#");
  assert.equal(getAccidentalLabel(2, "flat"), "2 bemóis: Bb, Eb");
});

test("campo maior de C tem os sete acordes esperados", () => {
  const field = buildHarmonicField("C", "major");
  assert.deepEqual(field.map((chord) => chord.symbol), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.deepEqual(field.map((chord) => chord.roman), ["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
  assert.deepEqual(field[6].notes, ["B", "D", "F"]);
  assert.equal(field[6].quality, "diminuto");
});

test("campo menor natural de A tem os sete acordes esperados", () => {
  const field = buildHarmonicField("A", "minor");
  assert.deepEqual(field.map((chord) => chord.symbol), ["Am", "B°", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(field.map((chord) => chord.roman), ["i", "ii°", "III", "iv", "v", "VI", "VII"]);
});

test("F# e Gb produzem enarmonia correta no sétimo grau", () => {
  assert.equal(buildHarmonicField("F#", "major")[6].symbol, "E#°");
  assert.equal(buildHarmonicField("Gb", "major")[6].symbol, "F°");
});

test("as 12 maiores e 12 menores devolvem 7 acordes", () => {
  for (const position of CIRCLE_OF_FIFTHS) {
    for (const spelling of ["sharp", "flat"]) {
      const names = getPositionNames(position, spelling);
      for (const [tonic, mode] of [[names.major, "major"], [names.minor, "minor"]]) {
        const field = buildHarmonicField(tonic, mode);
        assert.equal(field.length, 7, `${tonic} ${mode}`);
        assert.equal(field[0].notes.length, 3);
        for (const chord of field) {
          assert.match(chord.symbol, /^[A-G][#b]?/);
          assert.ok(["maior", "menor", "diminuto"].includes(chord.quality));
        }
      }
    }
  }
});
