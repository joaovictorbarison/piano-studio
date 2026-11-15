import test from "node:test";
import assert from "node:assert/strict";

import {
  arpeggioPattern,
  cadencePattern,
  chordTones,
  levadaPattern,
  progressionPattern,
  rhythmPattern,
  scalePattern,
} from "./patternBuilders.js";

test("chordTones devolve os intervalos de cada tipo", () => {
  assert.deepEqual(chordTones(60, "maj"), [60, 64, 67]);
  assert.deepEqual(chordTones(60, "min"), [60, 63, 67]);
  assert.deepEqual(chordTones(60, "dom7"), [60, 64, 67, 70]);
  assert.deepEqual(chordTones(60, "m7b5"), [60, 63, 66, 70]);
  assert.deepEqual(chordTones(60, "sus2"), [60, 62, 67]);
});

test("scalePattern monta a escala maior de Dó em duas oitavas", () => {
  const p = scalePattern({
    id: "esc-c-maior",
    title: "Escala maior em Dó",
    tonic: "C",
    mode: "major",
    octaves: 2,
    hands: "both",
    startOctave: 4,
    shape: "asc",
  });
  const alturas = p.voices
    .filter((v) => v.hand === "right")
    .flatMap((v) => v.notes.map((n) => n.midi));
  assert.equal(alturas.length, 15);
  assert.equal(alturas[0], 60);
  assert.equal(alturas[7], 72);
  assert.equal(alturas[14], 84);
  assert.equal(p.voices.filter((v) => v.hand === "left").length, 1);
});

test("scalePattern com shape asc-desc volta ao começo", () => {
  const p = scalePattern({
    id: "esc-c-ida-volta",
    title: "Escala ida e volta",
    tonic: "C",
    mode: "major",
    octaves: 1,
    hands: "right",
    shape: "asc-desc",
  });
  const alturas = p.voices[0].notes.map((n) => n.midi);
  assert.equal(alturas[0], 60);
  assert.equal(alturas[alturas.length - 1], 60);
});

test("arpeggioPattern gera o acorde com a inversão pedida", () => {
  const p = arpeggioPattern({
    id: "arp-c-maj",
    title: "Arpejo de Dó",
    tonic: "C",
    type: "maj",
    octaves: 1,
    hands: "right",
    inversion: 1,
  });
  const alturas = p.voices[0].notes.map((n) => n.midi);
  assert.deepEqual(alturas, [64, 67, 72]);
});

test("levadaPattern gera um padrão de dois tempos com baixo e acordes", () => {
  const p = levadaPattern({
    id: "lev-bossa-1",
    title: "Bossa 1",
    style: "bossa",
    rootMidi: 36,
    bars: 1,
  });
  assert.equal(p.voices.length, 2);
  assert.equal(p.voices[0].hand, "left");
  assert.equal(p.voices[1].hand, "right");
  assert.ok(p.voices[0].notes.length > 0);
  assert.ok(p.voices[1].notes.length > 0);
});

test("cadencePattern I-IV-V-I traz os quatro acordes na ordem", () => {
  const p = cadencePattern({ id: "cad-i4v1", title: "Cadência", type: "I-IV-V-I", rootMidi: 36 });
  assert.equal(p.chords.length, 4);
  assert.deepEqual(p.chords.map((c) => c.symbol), ["C", "F", "G", "C"]);
});

test("rhythmPattern sem altura não inventa pitch", () => {
  const p = rhythmPattern({ id: "rit-1", title: "Leitura", figures: [1, 2, 4], bars: 1, hand: "right" });
  assert.ok(p.voices[0].notes.length >= 3);
  assert.equal(p.voices[0].notes[0].midi.length, 0);
});

test("chordTones continua com a mesma saída após a integração", () => {
  assert.deepEqual(chordTones(60, "maj"), [60, 64, 67]);
  assert.deepEqual(chordTones(60, "min"), [60, 63, 67]);
  assert.deepEqual(chordTones(60, "dom7"), [60, 64, 67, 70]);
  assert.deepEqual(chordTones(60, "m7b5"), [60, 63, 66, 70]);
  assert.deepEqual(chordTones(60, "sus2"), [60, 62, 67]);
});

test("progressionPattern monta uma progressão da biblioteca", () => {
  const p = progressionPattern({
    id: "prog-teste",
    title: "I–V–vi–IV em Dó",
    progressionId: "p-1-5-6-4",
    tonic: "C",
    mode: "major",
    bars: 4,
  });
  assert.equal(p.voices.length, 2);
  assert.deepEqual(p.chords.map((c) => c.symbol), ["C", "G", "Am", "F"]);
});

test("chordTones preserva a oitava das extensões", () => {
  assert.deepEqual(chordTones(60, "add9"), [60, 64, 67, 74]);
  assert.deepEqual(chordTones(60, "dom13"), [60, 64, 67, 70, 74, 77, 81]);
});

test("progressionPattern sem 'bars' distribui um acorde por compasso", () => {
  const p = progressionPattern({
    id: "prog-teste",
    title: "I–V–vi–IV em Dó",
    progressionId: "p-1-5-6-4",
    tonic: "C",
    mode: "major",
  });
  assert.deepEqual(p.chords.map((c) => c.step), [0, 16, 32, 48]);
  assert.equal(p.bars, 4);
});

test("progressionPattern com mais compassos que acordes reparte sem sobrepor", () => {
  const p = progressionPattern({
    id: "prog-teste",
    title: "I–V–vi–IV em Dó",
    progressionId: "p-1-5-6-4",
    tonic: "C",
    mode: "major",
    bars: 2,
  });
  assert.deepEqual(p.chords.map((c) => c.step), [0, 8, 16, 24]);
});

test("progressionPattern: esquerda na fundamental, direita nas demais notas", () => {
  const p = progressionPattern({
    id: "prog-teste",
    title: "I–V–vi–IV em Dó",
    progressionId: "p-1-5-6-4",
    tonic: "C",
    mode: "major",
    bars: 4,
  });
  const left = p.voices.find((v) => v.hand === "left");
  const right = p.voices.find((v) => v.hand === "right");
  assert.deepEqual(left.notes.map((n) => n.midi), [48, 55, 57, 53]);
  assert.deepEqual(right.notes[0].midi, [64, 67]);
});
