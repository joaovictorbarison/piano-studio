import test from "node:test";
import assert from "node:assert/strict";

import {
  applyFadeOut,
  applyGain,
  limitDuration,
  trimLeadingSilence,
} from "./wav.mjs";

test("trimLeadingSilence corta só o silêncio inicial", () => {
  const input = Float32Array.from([0, 0, 0, 0.5, -0.5]);
  assert.deepEqual(Array.from(trimLeadingSilence(input, 0.001)), [0.5, -0.5]);
});

test("limitDuration limita pelo tempo máximo", () => {
  const input = new Float32Array(100);
  assert.equal(limitDuration(input, 10, 2).length, 20);
});

test("applyFadeOut zera o fim e preserva o início", () => {
  const out = applyFadeOut(Float32Array.from([1, 1, 1, 1]), 4, 0.5);
  assert.equal(out[0], 1);
  assert.ok(Math.abs(out[3]) < 0.01);
});

test("applyGain multiplica sem passar de 1", () => {
  const out = applyGain(Float32Array.from([0.5, 1, -1]), 1.5);
  assert.equal(out[0], 0.75);
  assert.equal(out[1], 1);
  assert.equal(out[2], -1);
});
