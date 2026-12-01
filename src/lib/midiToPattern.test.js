import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { midiToPattern } from "./midiToPattern.js";
import { parseSmf } from "./midiFile.js";
import { patternToEvents } from "./patternViews.js";
import { ERUDITE_SCORES } from "../data/eruditeScores.js";

/** Envelope de um arquivo MIDI de 2 faixas. */
function parsedDoisAcks({ bpm = 120, timeSignature = "4/4", resolution = 480, notes }) {
  return {
    bpm,
    timeSignature,
    resolution,
    tracks: [
      {
        events: notes
          .filter((n) => n.track === 0)
          .map((n) => ({ kind: "on", time: n.startTick, midi: n.midi })),
      },
      {
        events: notes
          .filter((n) => n.track === 1)
          .map((n) => ({ kind: "on", time: n.startTick, midi: n.midi })),
      },
    ],
    notes,
  };
}

test("duas faixas: faixa 0 → mão esquerda; demais → direita; grade de semicolcheias", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 48, startTick: 0, durTick: 240, velocity: 90, track: 0 },
      { midi: 60, startTick: 240, durTick: 240, velocity: 90, track: 0 },
      { midi: 64, startTick: 480, durTick: 240, velocity: 90, track: 1 },
      { midi: 67, startTick: 720, durTick: 240, velocity: 90, track: 1 },
    ],
  });

  const pattern = midiToPattern(parsed, { title: "Minha música" });

  assert.equal(pattern.stepsPerBeat, 4);
  assert.equal(pattern.timeSignature, "4/4");
  assert.equal(pattern.title, "Minha música");
  assert.equal(pattern.bpm, 120);

  const esquerda = pattern.voices.find((v) => v.hand === "left");
  const direita = pattern.voices.find((v) => v.hand === "right");
  assert.deepEqual(esquerda.notes.map((n) => n.midi), [[48], [60]]);
  assert.deepEqual(direita.notes.map((n) => n.midi), [[64], [67]]);

  // Todos os passos e durações são inteiros na grade de semicolcheias.
  for (const voz of pattern.voices) {
    for (const nota of voz.notes) {
      assert.ok(Number.isInteger(nota.step));
      assert.ok(Number.isInteger(nota.dur));
      assert.ok(nota.dur >= 1);
    }
  }
});

test("solo: abaixo/igual da mediana → esquerda; acima → direita", () => {
  const parsed = {
    bpm: 100,
    timeSignature: "4/4",
    resolution: 480,
    tracks: [{ events: [] }],
    notes: [
      { midi: 48, startTick: 0, durTick: 480, velocity: 90, track: 0 },
      { midi: 60, startTick: 480, durTick: 480, velocity: 90, track: 0 },
      { midi: 72, startTick: 960, durTick: 480, velocity: 90, track: 0 },
    ],
  };

  const pattern = midiToPattern(parsed, { title: "Solo" });
  const esquerda = pattern.voices.find((v) => v.hand === "left");
  const direita = pattern.voices.find((v) => v.hand === "right");

  assert.deepEqual(esquerda.notes.map((n) => n.midi), [[48], [60]]);
  assert.deepEqual(direita.notes.map((n) => n.midi), [[72]]);
});

test("patternToEvents roda no resultado: timeSec e durSec finitos", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 48, startTick: 0, durTick: 480, velocity: 90, track: 0 },
      { midi: 64, startTick: 480, durTick: 480, velocity: 90, track: 1 },
    ],
  });

  const pattern = midiToPattern(parsed, { title: "Sanitário" });
  const eventos = patternToEvents(pattern, pattern.bpm);

  assert.ok(eventos.length > 0);
  for (const evento of eventos) {
    assert.ok(Number.isFinite(evento.timeSec));
    assert.ok(Number.isFinite(evento.durSec));
    assert.ok(evento.durSec > 0);
  }
});

test("nota fora da grade (100 ticks) é encaixada no passo mais próximo e contabilizada", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 48, startTick: 100, durTick: 100, velocity: 90, track: 0 },
      { midi: 60, startTick: 240, durTick: 120, velocity: 90, track: 0 },
    ],
  });

  const pattern = midiToPattern(parsed, { title: "Fora da grade" });
  const esquerda = pattern.voices.find((v) => v.hand === "left");

  // A nota no tick 100 fica no passo 1 (120), não no 0 (0) nem no 2 (240).
  assert.equal(esquerda.notes[0].step, 1);
  // A nota curta (100 ticks → 0 passos pela fórmula) vira 1 passo mínimo.
  assert.ok(esquerda.notes[0].dur >= 1);
});

test("percussão GM (canal 9) é filtrada pelo conversor", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 48, startTick: 0, durTick: 240, velocity: 90, track: 0, channel: 0 },
      { midi: 36, startTick: 0, durTick: 240, velocity: 90, track: 0, channel: 9 },
    ],
  });

  const pattern = midiToPattern(parsed, { title: "Bateria" });
  const esquerda = pattern.voices.find((v) => v.hand === "left");

  assert.deepEqual(esquerda.notes.map((n) => n.midi), [[48]]);
});

test("options preenchem tonic/mode e o bpm de estudo vence o do MIDI", () => {
  const parsed = parsedDoisAcks({
    bpm: 37,
    notes: [
      { midi: 48, startTick: 0, durTick: 240, velocity: 90, track: 0 },
      { midi: 60, startTick: 240, durTick: 240, velocity: 90, track: 1 },
    ],
  });

  const pattern = midiToPattern(parsed, {
    title: "Cotovia", tonic: "G", mode: "minor", bpm: 108,
  });

  assert.equal(pattern.tonic, "G");
  assert.equal(pattern.mode, "minor");
  assert.equal(pattern.bpm, 108);
});

test("sem options, tonic/mode continuam nulos e o bpm vem do arquivo", () => {
  const parsed = parsedDoisAcks({
    bpm: 70,
    notes: [{ midi: 60, startTick: 0, durTick: 240, velocity: 90, track: 1 }],
  });
  const pattern = midiToPattern(parsed, { title: "Aluno" });
  assert.equal(pattern.tonic, null);
  assert.equal(pattern.mode, null);
  assert.equal(pattern.bpm, 70);
});

test("handMap ignora faixas de controle e coloca cada mão na faixa certa", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 36, startTick: 0, durTick: 240, velocity: 90, track: 0 },
      { midi: 60, startTick: 0, durTick: 240, velocity: 90, track: 1 },
      { midi: 67, startTick: 240, durTick: 240, velocity: 90, track: 2 },
      { midi: 72, startTick: 480, durTick: 240, velocity: 90, track: 3 },
    ],
  });

  const pattern = midiToPattern(parsed, {
    title: "Marcha",
    handMap: { 0: "ignore", 1: "right", 2: "ignore", 3: "left" },
  });

  assert.deepEqual(pattern.voices.find((v) => v.hand === "left").notes.map((n) => n.midi), [[72]]);
  // A faixa 2 está mapeada como "ignore" (como na Marcha real, onde ela é vazia),
  // então a nota 67 não entra em nenhuma mão.
  assert.deepEqual(pattern.voices.find((v) => v.hand === "right").notes.map((n) => n.midi), [[60]]);
});

test("cada handMap das peças deixa as mãos mapeadas com notas", () => {
  for (const score of ERUDITE_SCORES) {
    const tracks = Object.keys(score.handMap).map(Number);
    const parsed = parsedDoisAcks({
      notes: tracks.map((track) => ({
        midi: 48 + track, startTick: 0, durTick: 240, velocity: 90, track,
      })),
    });
    const pattern = midiToPattern(parsed, { title: score.catalogId, handMap: score.handMap });
    assert.ok(pattern.voices.find((v) => v.hand === "right")?.notes.length, score.catalogId);
    // Greensleeves (Mutopia) tem notas só na faixa 1: é uma peça de uma mão só.
    if (score.catalogId === "greensleeves") continue;
    assert.ok(pattern.voices.find((v) => v.hand === "left")?.notes.length, score.catalogId);
  }
});

test("o MIDI real do Rondó alla turca mantém a faixa 1 na mão direita e a 2 na esquerda", () => {
  const score = ERUDITE_SCORES.find((s) => s.catalogId === "rondo-alla-turca");
  const bytes = new Uint8Array(
    readFileSync(fileURLToPath(new URL(`../../public${score.src}`, import.meta.url))),
  );
  const parsed = parseSmf(bytes);
  const notasPorFaixa = { 1: 0, 2: 0 };
  for (const nota of parsed.notes) {
    if (nota.track in notasPorFaixa) notasPorFaixa[nota.track] += 1;
  }

  assert.ok(notasPorFaixa[1] > 0, "faixa 1 sem notas");
  assert.ok(notasPorFaixa[2] > 0, "faixa 2 sem notas");

  const pattern = midiToPattern(parsed, { handMap: score.handMap });
  const direita = pattern.voices.find((v) => v.hand === "right");
  const esquerda = pattern.voices.find((v) => v.hand === "left");

  assert.equal(direita.notes.length, notasPorFaixa[1]);
  assert.equal(esquerda.notes.length, notasPorFaixa[2]);
});

test("bars é ceil(totalSteps / stepsPerBar) e respecta 1 compasso mínimo", () => {
  const parsed = parsedDoisAcks({
    notes: [
      { midi: 48, startTick: 0, durTick: 1, velocity: 90, track: 0 },
    ],
  });

  const pattern = midiToPattern(parsed, { title: "Barras" });
  assert.ok(pattern.bars >= 1);

  // 4/4 com 16 passos por compasso → uma nota de 1 tick deve caber em 1 compasso.
  assert.equal(pattern.bars, 1);
});

test("compassos 3/8 e 9/8 usam 6 e 18 passos por compasso", () => {
  const m3 = {
    bpm: 72, timeSignature: "3/8", resolution: 480,
    tracks: [{ events: [] }, { events: [] }],
    notes: [{ midi: 60, startTick: 720, durTick: 720, velocity: 90, track: 1 }],
  };
  const p3 = midiToPattern(m3, { title: "3/8" });
  assert.equal(p3.timeSignature, "3/8");
  assert.equal(p3.bars, 2);

  const m9 = {
    bpm: 66, timeSignature: "9/8", resolution: 480,
    tracks: [{ events: [] }, { events: [] }],
    notes: [{ midi: 60, startTick: 0, durTick: 2160, velocity: 90, track: 1 }],
  };
  const p9 = midiToPattern(m9, { title: "9/8" });
  assert.equal(p9.timeSignature, "9/8");
  assert.equal(p9.bars, 1);
});
