import test from "node:test";
import assert from "node:assert/strict";

import { getPattern } from "../data/patterns/index.js";
import { transposePattern } from "./transposePattern.js";

test("transposePattern desloca todas as alturas de Dó para Ré", () => {
  const arpejo = getPattern("tec-arpejo");
  const emD = transposePattern(arpejo, "D");

  assert.equal(emD.tonic, "D");
  assert.deepEqual(
    emD.voices[0].notes.map((n) => n.step),
    arpejo.voices[0].notes.map((n) => n.step),
  );
  assert.deepEqual(
    emD.voices[0].notes.flatMap((n) => n.midi),
    [62, 66, 69, 74, 78, 81, 86, 81, 78, 74, 69, 66, 62],
  );
});

test("transposePattern mantém o objeto original intocado", () => {
  const original = getPattern("tec-arpejo");
  const copiaOriginal = JSON.parse(JSON.stringify(original));

  transposePattern(original, "Eb");

  assert.deepEqual(original, copiaOriginal);
});

test("transposePattern transpõe cifres preservando o sufixo", () => {
  const voiceLeading = getPattern("tec-voice-leading");
  const emG = transposePattern(voiceLeading, "G");

  assert.equal(emG.tonic, "G");
  assert.deepEqual(
    emG.chords.map((c) => c.symbol),
    ["G", "Cmaj7", "D7", "G"],
  );
});

test("transposePattern normaliza para o menor intervalo direto (Dó→Si = -1)", () => {
  const cromatica = getPattern("tec-cromatica");
  const emSi = transposePattern(cromatica, "B");

  // delta = -1, não +11
  assert.deepEqual(
    emSi.voices[0].notes.slice(0, 5).map((n) => n.midi),
    cromatica.voices[0].notes.slice(0, 5).map((n) => n.midi.map((m) => m - 1)),
  );
});

test("transposePattern cobre os 12 tons sem erro", () => {
  const arpejo = getPattern("tec-arpejo");
  const tons = ["C", "C#", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  for (const ton of tons) {
    const t = transposePattern(arpejo, ton);
    assert.equal(t.tonic, ton);
    for (const voz of t.voices) {
      for (const nota of voz.notes) {
        assert.ok(nota.midi.every((m) => m >= 0 && m <= 127));
      }
    }
  }
});

test("numa progressão, cabeamento mm / cifres também altera", () => {
  const prog = getPattern("prog-p-1-5-6-4");
  const emBb = transposePattern(prog, "Bb");

  assert.equal(emBb.tonic, "Bb");
  // I – V – vi – IV de Bb: Bb F Gm Eb
  assert.deepEqual(
    emBb.chords.map((c) => c.symbol),
    ["Bb", "F", "Gm", "Eb"],
  );
});
