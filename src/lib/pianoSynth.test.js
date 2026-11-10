import test from "node:test";
import assert from "node:assert/strict";

import { isMidiInPianoRange, playSynthNote, synthVoice } from "./pianoSynth.js";

test("a faixa do piano é de A0 a C8", () => {
  assert.equal(isMidiInPianoRange(21), true);
  assert.equal(isMidiInPianoRange(108), true);
  assert.equal(isMidiInPianoRange(20), false);
  assert.equal(isMidiInPianoRange(109), false);
});

test("synthVoice tem três parciais e decaimento que cai com a altura", () => {
  const grave = synthVoice(21);
  const agudo = synthVoice(108);
  assert.equal(grave.partials.length, 3);
  assert.equal(grave.partials[0].ratio, 1);
  assert.ok(grave.decay > agudo.decay);
});

test("a frequência segue a afinação padrão", () => {
  const voz = synthVoice(69);
  assert.ok(Math.abs(voz.frequency - 440) < 0.001);
});

test("sem Web Audio, tocar uma nota não quebra", () => {
  assert.doesNotThrow(() => playSynthNote(60));
});
