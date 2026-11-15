import test from "node:test";
import assert from "node:assert/strict";

import {
  PROGRESSIONS,
  buildProgressionChords,
  getProgression,
  parseNumeral,
} from "./progressions.js";

test("a biblioteca tem ids únicos e campos obrigatórios", () => {
  const ids = new Set();
  for (const progressao of PROGRESSIONS) {
    assert.ok(progressao.id, "toda progressão precisa de id");
    assert.equal(ids.has(progressao.id), false, `id repetido: ${progressao.id}`);
    ids.add(progressao.id);
    assert.ok(progressao.name.trim().length > 0);
    assert.ok(progressao.style.trim().length > 0);
    assert.ok(["iniciante", "basico", "intermediario", "avancado"].includes(progressao.level));
    assert.ok(Array.isArray(progressao.numerals) && progressao.numerals.length > 0);
  }
});

test("a biblioteca cobre as 24 progressões previstas", () => {
  assert.equal(PROGRESSIONS.length, 24);
});

test("buildProgressionChords monta I–V–vi–IV em Dó", () => {
  const chords = buildProgressionChords(
    { numerals: ["I", "V", "vi", "IV"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["C", "G", "Am", "F"]);
  assert.deepEqual(chords.map((c) => c.notes), [
    ["C", "E", "G"],
    ["G", "B", "D"],
    ["A", "C", "E"],
    ["F", "A", "C"],
  ]);
});

test("buildProgressionChords monta i–iv–V–i em Lá menor", () => {
  const chords = buildProgressionChords(
    { numerals: ["i", "iv", "V", "i"] },
    "A",
    "minor",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Am", "Dm", "E", "Am"]);
});

test("buildProgressionChords monta ii–V–I com sétimas", () => {
  const chords = buildProgressionChords(
    { numerals: ["ii7", "V7", "Imaj7"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Dm7", "G7", "Cmaj7"]);
});

test("buildProgressionChords aplica acidentes", () => {
  const chords = buildProgressionChords(
    { numerals: ["bVII", "IV", "I"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Bb", "F", "C"]);
  assert.deepEqual(chords[0].notes, ["Bb", "D", "F"]);
});

test("buildProgressionChords monta vii° em Sol maior", () => {
  const chords = buildProgressionChords(
    { numerals: ["vii°", "I"] },
    "G",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["F#°", "G"]);
  assert.deepEqual(chords[0].notes, ["F#", "A", "C"]);
});

test("buildProgressionChords aplica bemol duplo em grau já bemol", () => {
  const chords = buildProgressionChords(
    { numerals: ["bII"] },
    "Db",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["Ebb"]);
  assert.deepEqual(chords[0].notes, ["Ebb", "Gb", "Bbb"]);
});

test("buildProgressionChords pula numeral inválido", () => {
  const chords = buildProgressionChords(
    { numerals: ["I", "X", "V"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.symbol), ["C", "G"]);
});

test("buildProgressionChords devolve vazio para tom desconhecido", () => {
  assert.deepEqual(buildProgressionChords({ numerals: ["I"] }, "H", "major"), []);
});

test("parseNumeral lê grau, acidente, qualidade e sufixo", () => {
  assert.deepEqual(parseNumeral("V7"), {
    degree: 5, accidental: "", qualityMark: "", suffix: "7", upper: true,
  });
  assert.deepEqual(parseNumeral("bVII"), {
    degree: 7, accidental: "b", qualityMark: "", suffix: "", upper: true,
  });
  assert.deepEqual(parseNumeral("vii°"), {
    degree: 7, accidental: "", qualityMark: "°", suffix: "", upper: false,
  });
  assert.deepEqual(parseNumeral("iim7"), {
    degree: 2, accidental: "", qualityMark: "", suffix: "m7", upper: false,
  });
  assert.equal(parseNumeral("X"), null);
  assert.equal(parseNumeral("I V"), null);
  assert.equal(parseNumeral(""), null);
});

test("getProgression encontra pelo id e devolve null quando não existe", () => {
  assert.equal(getProgression("p-1-5-6-4")?.name, "I–V–vi–IV");
  assert.equal(getProgression("nao-existe"), null);
});

test("buildProgressionChords devolve o tipo de cada acorde", () => {
  const chords = buildProgressionChords(
    { numerals: ["ii7", "V7", "Imaj7"] },
    "C",
    "major",
  );
  assert.deepEqual(chords.map((c) => c.typeId), ["min7", "dom7", "maj7"]);
});
