import test from "node:test";
import assert from "node:assert/strict";

import { soundingNow } from "./soundingNow.js";

test("evento único ativo no começo e no fim do seu intervalo", () => {
  const events = [{ midi: 60, timeSec: 1.0, durSec: 0.5 }];

  assert.deepEqual(soundingNow(events, 1.0), [60]);
  assert.deepEqual(soundingNow(events, 1.49), [60]);
  assert.deepEqual(soundingNow(events, 1.5), []);
  assert.deepEqual(soundingNow(events, 0.99), []);
});

test("acorde: todas as alturas ativas devolvem juntas, ordenadas", () => {
  const events = [
    { midi: 67, timeSec: 2, durSec: 1 },
    { midi: 60, timeSec: 2, durSec: 1 },
    { midi: 64, timeSec: 2, durSec: 1 },
  ];

  assert.deepEqual(soundingNow(events, 2.5), [60, 64, 67]);
});

test("notas consecutivas que se sobrepõem devolvem as duas", () => {
  const events = [
    { midi: 60, timeSec: 0, durSec: 2 },
    { midi: 64, timeSec: 1, durSec: 1 },
  ];

  assert.deepEqual(soundingNow(events, 1.5), [60, 64]);
  assert.deepEqual(soundingNow(events, 0.5), [60]);
});

test("lista vazia devolve array vazio", () => {
  assert.deepEqual(soundingNow([], 0), []);
});

test("tempo negativo (pré-roll) não quebra: nada soa ainda", () => {
  const events = [{ midi: 60, timeSec: 0, durSec: 1 }];

  assert.deepEqual(soundingNow(events, -2), []);
});
