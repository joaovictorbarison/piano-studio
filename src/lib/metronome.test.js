import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_BPM,
  MAX_BPM,
  MIN_BPM,
  TIME_SIGNATURES,
  clampBpm,
  clampVolume,
  clickParams,
  getBeatsPerBar,
  getDrumBarIndex,
  getNextVolume,
  normalizeCountInBars,
  secondsPerBeat,
  subdivisionsFor,
  normalizeSubdivision,
  normalizeMetronomeSound,
} from "./metronome.js";

test("clampBpm mantém o andamento dentro dos limites", () => {
  assert.equal(clampBpm(80), 80);
  assert.equal(clampBpm(10), MIN_BPM);
  assert.equal(clampBpm(999), MAX_BPM);
  assert.equal(clampBpm(80.6), 81);
  assert.equal(clampBpm("100"), 100);
  assert.equal(clampBpm("abc"), DEFAULT_BPM);
});

test("clampVolume mantém o volume entre 0 e 1", () => {
  assert.equal(clampVolume(0.5), 0.5);
  assert.equal(clampVolume(-1), 0);
  assert.equal(clampVolume(2), 1);
  assert.equal(clampVolume("0.25"), 0.25);
});

test("getNextVolume silencia e restaura o último volume audível", () => {
  assert.equal(getNextVolume(0.8, 0.8), 0);
  assert.equal(getNextVolume(0, 0.6), 0.6);
  assert.equal(getNextVolume(0), 0.8);
  assert.equal(getNextVolume(0, 0), 0.8);
  assert.equal(getNextVolume(0, -1), 0.8);
  assert.equal(getNextVolume(0, 1.5), 1);
});

test("getBeatsPerBar lê o compasso escolhido", () => {
  assert.equal(getBeatsPerBar("2/4"), 2);
  assert.equal(getBeatsPerBar("3/4"), 3);
  assert.equal(getBeatsPerBar("4/4"), 4);
  // Compasso desconhecido cai no padrão 4/4.
  assert.equal(getBeatsPerBar("6/8"), 4);
});

test("TIME_SIGNATURES oferece 2/4, 3/4 e 4/4", () => {
  assert.deepEqual(
    TIME_SIGNATURES.map((entry) => entry.id),
    ["2/4", "3/4", "4/4"],
  );
});

test("secondsPerBeat converte BPM em segundos", () => {
  assert.equal(secondsPerBeat(60), 1);
  assert.equal(secondsPerBeat(120), 0.5);
  assert.equal(secondsPerBeat(80), 0.75);
  // BPM inválido cai no mínimo (40 BPM).
  assert.equal(secondsPerBeat(0), 60 / MIN_BPM);
});

test("normalizeCountInBars liga a contagem só com bateria", () => {
  assert.equal(normalizeCountInBars(undefined, true), 1);
  assert.equal(normalizeCountInBars(0, true), 0);
  assert.equal(normalizeCountInBars(1, true), 1);
  assert.equal(normalizeCountInBars(1, false), 0);
});

test("getDrumBarIndex esconde a bateria durante a contagem", () => {
  assert.equal(getDrumBarIndex(0, 1), null);
  assert.equal(getDrumBarIndex(1, 1), 0);
  assert.equal(getDrumBarIndex(2, 1), 1);
  assert.equal(getDrumBarIndex(0, 0), 0);
  assert.equal(getDrumBarIndex(3, 0), 3);
});

test("subdivisionsFor devolve os cliques extras corretos", () => {
  assert.deepEqual(subdivisionsFor(1, "none"), []);
  assert.deepEqual(subdivisionsFor(1, "eighth"), [0.5]);
  assert.deepEqual(subdivisionsFor(1, "triplet"), [1 / 3, 2 / 3]);
  assert.deepEqual(subdivisionsFor(2, "eighth"), [1]);
  assert.deepEqual(subdivisionsFor(2, "triplet"), [2 / 3, 4 / 3]);
});

test("normalizeSubdivision/normalizeMetronomeSound toleram lixo", () => {
  assert.equal(normalizeSubdivision("colcheia"), "none");
  assert.equal(normalizeSubdivision("eighth"), "eighth");
  assert.equal(normalizeSubdivision("eighth "), "eighth");
  assert.equal(normalizeSubdivision("triplet"), "triplet");
  assert.equal(normalizeSubdivision("TRIPLET"), "triplet");

  assert.equal(normalizeMetronomeSound("woodblock"), "woodblock");
  assert.equal(normalizeMetronomeSound("bell"), "bell");
  assert.equal(normalizeMetronomeSound("BELL"), "bell");
  assert.equal(normalizeMetronomeSound("electronic"), "electronic");
  assert.equal(normalizeMetronomeSound(" electronic "), "electronic");
  assert.equal(normalizeMetronomeSound("garbage"), "woodblock");
});

test("clickParams respeita o timbre selecionado", () => {
  assert.deepEqual(clickParams("woodblock", false), { type: "triangle", frequency: 1040, decay: 0.035 });
  assert.deepEqual(clickParams("woodblock", true), { type: "triangle", frequency: 1560, decay: 0.035 });
  assert.deepEqual(clickParams("bell", false), { type: "sine", frequency: 990, decay: 0.09 });
  assert.deepEqual(clickParams("bell", true), { type: "sine", frequency: 1560, decay: 0.09 });
  assert.deepEqual(clickParams("electronic", false), { type: "square", frequency: 990, decay: 0.045 });
  assert.deepEqual(clickParams("electronic", true), { type: "square", frequency: 1560, decay: 0.045 });
  // timbre desconhecido do fallback do woodblock
  assert.deepEqual(clickParams("junk", true), { type: "triangle", frequency: 1560, decay: 0.035 });
});
