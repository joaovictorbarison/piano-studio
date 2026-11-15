import test from "node:test";
import assert from "node:assert/strict";

import {
  patternToEvents,
  patternToFalling,
  patternToGrid,
  patternToStaff,
  stepTimeSeconds,
} from "./patternViews.js";

const LEVADA = {
  id: "lev-teste",
  title: "Bossa 1",
  level: "intermediario",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 120,
  stepsPerBeat: 4,
  bars: 1,
  voices: [
    { hand: "left", notes: [{ step: 0, dur: 4, midi: 48 }] },
    { hand: "right", notes: [{ step: 2, dur: 2, midi: [60, 64, 67] }] },
  ],
  chords: [{ step: 0, dur: 4, symbol: "Cmaj7" }],
};

test("patternToEvents converte passo em tempo, uma entrada por altura", () => {
  const eventos = patternToEvents(LEVADA, 120);
  assert.equal(eventos.length, 4);
  const baixo = eventos.find((e) => e.hand === "left");
  assert.equal(baixo.timeSec, 0);
  assert.equal(baixo.midi, 48);
  const acorde = eventos.filter((e) => e.hand === "right");
  assert.equal(acorde.length, 3);
  // passo 2 de semicolcheia: 2 passos x (60/120)/4 s = 0,25 s
  assert.equal(acorde[0].timeSec, 0.25);
});

test("patternToStaff devolve as duas vozes e as cifres", () => {
  const staff = patternToStaff(LEVADA);
  assert.equal(staff.staves.length, 2);
  assert.equal(staff.staves[0].hand, "left");
  assert.equal(staff.staves[1].hand, "right");
  assert.equal(staff.staves[1].notes.length, 3);
  assert.deepEqual(staff.chords, [{ step: 0, symbol: "Cmaj7" }]);
  assert.equal(staff.timeSignature, "4/4");
});

test("patternToFalling devolve milissegundos", () => {
  const caindo = patternToFalling(LEVADA, 120);
  const baixo = caindo.find((n) => n.midi === 48);
  assert.equal(baixo.startMs, 0);
  const acorde = caindo.find((n) => n.midi === 60);
  assert.equal(acorde.startMs, 250);
});

test("patternToGrid lista as alturas por passo", () => {
  const grade = patternToGrid(LEVADA);
  assert.equal(grade.stepsPerBar, 16);
  assert.equal(grade.totalSteps, 16);
  assert.equal(grade.columns[0].length, 1);
  assert.equal(grade.columns[0][0].midi, 48);
  assert.equal(grade.columns[2].length, 3);
});

test("nota que atravessa a barra não perde passos nem invade o compasso errado", () => {
  const grade = patternToGrid({
    ...LEVADA,
    voices: [{ hand: "right", notes: [{ step: 15, dur: 3, midi: 60 }] }],
  });
  assert.equal(grade.columns[15].length, 1);
  assert.equal(grade.columns[15][0].midi, 60);
  assert.equal(grade.columns.length, 16);
  assert.equal(grade.columns[16], undefined);
});

test("as quatro vistas derivam do mesmo dado", () => {
  const eventos = patternToEvents(LEVADA, 120);
  const staff = patternToStaff(LEVADA);
  const caindo = patternToFalling(LEVADA, 120);
  const grade = patternToGrid(LEVADA);
  assert.equal(eventos.length, caindo.length);
  assert.equal(
    staff.staves.reduce((n, s) => n + s.notes.length, 0),
    caindo.length,
  );
  assert.equal(
    grade.columns.reduce((n, c) => n + c.length, 0),
    caindo.length,
  );
});

test("stepTimeSeconds escala linearmente com o BPM", () => {
  // passo 4 com stepsPerBeat 4 = 1 tempo
  assert.equal(stepTimeSeconds(LEVADA, 4, 120), 0.5);
  assert.equal(stepTimeSeconds(LEVADA, 4, 60), 1);
  assert.equal(stepTimeSeconds(LEVADA, 0, 120), 0);
});

const SEM_ALTURA = {
  ...LEVADA,
  id: "rit-1",
  voices: [{ hand: "right", notes: [{ step: 0, dur: 4, midi: [] }] }],
};

test("patternToStaff devolve midi nulo na nota sem altura", () => {
  const staff = patternToStaff(SEM_ALTURA);
  assert.equal(staff.staves[1].notes.length, 1);
  assert.equal(staff.staves[1].notes[0].midi, null);
});

test("patternToGrid devolve midi nulo na célula sem altura", () => {
  const grade = patternToGrid(SEM_ALTURA);
  assert.equal(grade.columns[0].length, 1);
  assert.equal(grade.columns[0][0].midi, null);
});

test("patternToEvents ignora a nota sem altura", () => {
  assert.deepEqual(patternToEvents(SEM_ALTURA, 120), []);
});
