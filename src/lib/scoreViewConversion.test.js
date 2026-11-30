/**
 * Testes das conversões puras de `scoreViewConversion.js`.
 */

import test from "node:test";
import assert from "node:assert/strict";


test("decomporPassos devolve a grade exata de pausas", async () => {
  const { decomporPassos, TICKS_POR_TEMPO } = await import("./scoreViewConversion.js");

  // 8 passos (2 tempos) em 4/4 = uma mínima exata.
  assert.deepEqual(decomporPassos(8, 4), [
    { duration: "h", dots: 0, ticks: 2 * TICKS_POR_TEMPO },
  ]);

  // 2 passos (colcheia).
  assert.deepEqual(decomporPassos(2, 4), [
    { duration: "8", dots: 0, ticks: Math.round(0.5 * TICKS_POR_TEMPO) },
  ]);

  // 16 passos (4 tempos) = semibreve.
  assert.deepEqual(decomporPassos(16, 4), [
    { duration: "w", dots: 0, ticks: 4 * TICKS_POR_TEMPO },
  ]);

  // 7 passos (1,75 tempos) = semínima pontuada + semicolcheia.
  assert.deepEqual(decomporPassos(7, 4), [
    { duration: "q", dots: 1, ticks: Math.round(1.5 * TICKS_POR_TEMPO) },
    { duration: "16", dots: 0, ticks: Math.round(0.25 * TICKS_POR_TEMPO) },
  ]);

  // 6 passos (1,5 tempos) = semínima pontuada exata.
  assert.deepEqual(decomporPassos(6, 4), [
    { duration: "q", dots: 1, ticks: Math.round(1.5 * TICKS_POR_TEMPO) },
  ]);

  // 4 passos (1 tempo) = semínima.
  assert.deepEqual(decomporPassos(4, 4), [
    { duration: "q", dots: 0, ticks: TICKS_POR_TEMPO },
  ]);

  // A soma dos ticks é sempre igual à lacuna (arredondada para inteiro).
  for (let passos = 1; passos <= 64; passos += 1) {
    const partes = decomporPassos(passos, 4);
    const soma = partes.reduce((total, parte) => total + parte.ticks, 0);
    const alvo = Math.round((passos * TICKS_POR_TEMPO) / 4);
    assert.equal(soma, alvo, `${passos} passos devem somar ${alvo} ticks`);
  }

  // Zero é vazio; valores inválidos não explodem.
  assert.deepEqual(decomporPassos(0, 4), []);
  assert.deepEqual(decomporPassos(-3, 4), []);
  assert.deepEqual(decomporPassos(Number.NaN, 4), []);
});

test("midiParaChave grafia bemóis da armadura e mantém cromáticos com sustenido", async () => {
  const { midiParaChave } = await import("./scoreViewConversion.js");
  const Gm = { tonic: "G", mode: "minor" }; // Si♭, Mi♭
  const F = { tonic: "F", mode: "major" };  // só Si♭
  const D = { tonic: "D", mode: "major" };  // F♯, C♯
  const G = { tonic: "G", mode: "major" };  // só F♯

  assert.equal(midiParaChave(58, Gm), "bb/3");
  assert.equal(midiParaChave(63, Gm), "eb/4");
  assert.equal(midiParaChave(70, Gm), "bb/4");
  assert.equal(midiParaChave(66, Gm), "f#/4");
  assert.equal(midiParaChave(70, F), "bb/4");
  assert.equal(midiParaChave(63, F), "d#/4");
  assert.equal(midiParaChave(66, F), "f#/4");
  assert.equal(midiParaChave(66, D), "f#/4");
  assert.equal(midiParaChave(61, D), "c#/4");
  assert.equal(midiParaChave(63, D), "d#/4");
  assert.equal(midiParaChave(66, G), "f#/4");
  assert.equal(midiParaChave(61, G), "c#/4");
  assert.equal(midiParaChave(61, { tonic: "C", mode: "major" }), "c#/4");
  assert.equal(midiParaChave(61), "c#/4");
});
