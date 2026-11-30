import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_MIDI,
  MIN_MIDI,
  beatsPerBar,
  effectiveStep,
  isValidPattern,
  normalizePattern,
  patternCheckpoints,
  patternNotes,
  stepAtTime,
  stepsPerBar,
  totalSteps,
} from "./pattern.js";

const ESCALA = {
  id: "esc-c-maior",
  title: "Escala maior em Dó",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 80,
  stepsPerBeat: 4,
  bars: 1,
  voices: [
    { hand: "right", notes: [{ step: 0, dur: 2, midi: 60 }] },
  ],
};

test("beatsPerBar lê o compasso e cai em 4/4 quando desconhecido", () => {
  assert.equal(beatsPerBar("2/4"), 2);
  assert.equal(beatsPerBar("3/4"), 3);
  assert.equal(beatsPerBar("4/4"), 4);
  assert.equal(beatsPerBar("6/8"), 4);
  assert.equal(beatsPerBar("3/8"), 1.5);
  assert.equal(beatsPerBar("9/8"), 4.5);
  assert.equal(stepsPerBar({ timeSignature: "3/8", stepsPerBeat: 4 }), 6);
  assert.equal(stepsPerBar({ timeSignature: "9/8", stepsPerBeat: 4 }), 18);
});

test("a grade tem 16 passos por compasso em 4/4 com semicolcheia", () => {
  assert.equal(stepsPerBar(ESCALA), 16);
  assert.equal(totalSteps(ESCALA), 16);
  assert.equal(totalSteps({ ...ESCALA, bars: 3 }), 48);
});

test("isValidPattern exige id, título, compasso e vozes", () => {
  assert.equal(isValidPattern(ESCALA), true);
  assert.equal(isValidPattern({ ...ESCALA, id: "" }), false);
  assert.equal(isValidPattern({ ...ESCALA, timeSignature: "7/8" }), false);
  assert.equal(isValidPattern({ ...ESCALA, voices: [] }), false);
  assert.equal(isValidPattern(null), false);
});

test("normalizePattern completa o que falta e nunca devolve voz vazia", () => {
  const p = normalizePattern({ id: "x", title: "Teste" });
  assert.equal(p.timeSignature, "4/4");
  assert.equal(p.stepsPerBeat, 4);
  assert.equal(p.bars, 1);
  assert.equal(p.level, "iniciante");
  assert.deepEqual(p.voices, []);
});

test("patternNotes achata as vozes e ordena por passo", () => {
  const notas = patternNotes({
    ...ESCALA,
    voices: [
      { hand: "right", notes: [{ step: 4, dur: 2, midi: 67 }] },
      { hand: "left", notes: [{ step: 0, dur: 4, midi: 48 }] },
    ],
  });
  assert.equal(notas.length, 2);
  assert.equal(notas[0].step, 0);
  assert.equal(notas[0].hand, "left");
  assert.equal(notas[1].step, 4);
  assert.deepEqual(notas[0].midi, [48]);
});

test("patternCheckpoints agrupa por passo e não repete altura", () => {
  const cps = patternCheckpoints({
    ...ESCALA,
    voices: [{ hand: "right", notes: [{ step: 0, dur: 2, midi: [60, 60, 64] }] }],
  });
  assert.equal(cps.length, 1);
  assert.deepEqual(cps[0].midis, [60, 64]);
});

test("patternCheckpoints ignora a nota sem altura", () => {
  const cps = patternCheckpoints({
    ...ESCALA,
    voices: [
      { hand: "right", notes: [{ step: 0, dur: 2, midi: [] }] },
      { hand: "right", notes: [{ step: 0, dur: 2, midi: [67, 60] }] },
    ],
  });
  assert.equal(cps.length, 1);
  // Só as alturas com som entram no checkpoint, e ordenadas.
  assert.deepEqual(cps[0].midis, [60, 67]);
});

test("um passo só com nota sem altura não vira checkpoint", () => {
  const cps = patternCheckpoints({
    ...ESCALA,
    voices: [
      { hand: "right", notes: [{ step: 0, dur: 2, midi: [] }] },
      { hand: "right", notes: [{ step: 4, dur: 2, midi: 60 }] },
    ],
  });
  assert.equal(cps.length, 1);
  assert.equal(cps[0].step, 4);
  assert.deepEqual(cps[0].midis, [60]);
});

test("effectiveStep desloca a colcheia quando há swing", () => {
  const reto = { ...ESCALA, stepsPerBeat: 4, swing: 0 };
  assert.equal(effectiveStep(reto, 2), 2);
  const swing = { ...ESCALA, stepsPerBeat: 4, swing: 0.66 };
  assert.equal(effectiveStep(swing, 2), 2.64);
  assert.equal(effectiveStep(swing, 6), 6.64);
});

test("swing em grade de tercina não desloca nada e não come o passo", () => {
  const tercina = { ...ESCALA, stepsPerBeat: 3, swing: 0.66 };
  assert.equal(effectiveStep(tercina, 1), 1);
  assert.equal(effectiveStep(tercina, 2), 2);
});

test("a faixa do piano é A0 a C8", () => {
  assert.equal(MIN_MIDI, 21);
  assert.equal(MAX_MIDI, 108);
});

const SEM_ALTURA = {
  ...ESCALA,
  id: "rit-1",
  voices: [{ hand: "right", notes: [{ step: 0, dur: 2, midi: [] }] }],
};

test("patternNotes devolve uma entrada para a nota sem altura", () => {
  const notas = patternNotes(SEM_ALTURA);
  assert.equal(notas.length, 1);
  assert.deepEqual(notas[0].midi, []);
  assert.equal(notas[0].step, 0);
});

test("patternNotes ordena sem quebrar quando há nota sem altura", () => {
  const notas = patternNotes({
    ...ESCALA,
    voices: [
      { hand: "right", notes: [{ step: 0, dur: 2, midi: [] }] },
      { hand: "right", notes: [{ step: 0, dur: 2, midi: 72 }] },
      { hand: "right", notes: [{ step: 4, dur: 2, midi: 60 }] },
    ],
  });
  assert.equal(notas.length, 3);
  assert.equal(notas[0].step, 0);
  assert.equal(notas[1].step, 0);
  assert.equal(notas[2].step, 4);
});


const PADRAO_STEP_AT = {
  id: "padrao-step-at",
  title: "Padrão para stepAtTime",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 120,
  stepsPerBeat: 4,
  bars: 2,
  voices: [{ hand: "right", notes: [{ step: 0, dur: 1, midi: 60 }] }],
};

test("stepAtTime: zero ou negativo devolve passo 0", () => {
  assert.equal(stepAtTime(PADRAO_STEP_AT, 120, 0), 0);
  assert.equal(stepAtTime(PADRAO_STEP_AT, 120, -1), 0);
});

test("stepAtTime: logo após o início, o passo é 0", () => {
  assert.equal(stepAtTime(PADRAO_STEP_AT, 120, 0.1), 0);
});

test("stepAtTime: no fim do padrão devolve totalSteps", () => {
  assert.equal(stepAtTime(PADRAO_STEP_AT, 120, 999), 32);
});

test("stepAtTime: metade do padrão (120 bpm, 2 compassos) → passo 16", () => {
  // 2 compassos de 4/4 a 120 bpm = 4 s totais → metade = 2 s → passo 16.
  assert.equal(stepAtTime(PADRAO_STEP_AT, 120, 2), 16);
});

test("stepAtTime: não trava em swing (genérico do swing 2/3)", () => {
  const comSwing = { ...PADRAO_STEP_AT, swing: 2 / 3 };
  assert.ok(Number.isFinite(stepAtTime(comSwing, 120, 1.5)));
});
