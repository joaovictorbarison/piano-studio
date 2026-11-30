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

  const Db = { tonic: "Db", mode: "major" };
  assert.equal(midiParaChave(61, Db), "db/4");
  assert.equal(midiParaChave(63, Db), "eb/4");
  assert.equal(midiParaChave(66, Db), "gb/4");
  assert.equal(midiParaChave(68, Db), "ab/4");
  assert.equal(midiParaChave(70, Db), "bb/4");
  assert.equal(midiParaChave(66, { tonic: "C", mode: "major" }), "f#/4");
});

test("meterParaVoz devolve numBeats inteiro em /4 e /8 sem mudar os ticks", async () => {
  const { meterParaVoz, TICKS_NOTA_INTEIRA } = await import("./scoreViewConversion.js");

  for (const [compassos, batidas, esperado] of [
    [105, 1.5, 315],   // Für Elise: 105 compassos de 3/8
    [72, 4.5, 648],    // Clair de Lune: 72 compassos de 9/8
    [10, 4, 80],       // 4/4
    [8, 2, 32],        // 2/4
  ]) {
    const meter = meterParaVoz(compassos, batidas);
    assert.deepEqual(meter, { numBeats: esperado, beatValue: 8 });
    assert.ok(Number.isSafeInteger(meter.numBeats));
    assert.ok(meter.numBeats > 0);
    assert.equal(
      meter.numBeats * (TICKS_NOTA_INTEIRA / meter.beatValue),
      compassos * batidas * (TICKS_NOTA_INTEIRA / 4),
    );
  }

  assert.deepEqual(meterParaVoz(Number.NaN, undefined), { numBeats: 8, beatValue: 8 });
});

test("segmentarNotasPorCompasso separa vozes sobrepostas e fatiamento entre compassos", async () => {
  const { segmentarNotasPorCompasso } = await import("./scoreViewConversion.js");

  // Nota longa no passo 0 (dur 8) + nota no passo 2 (dur 2) na mesma mão:
  // precisa ir para trilhas separadas em vez de se sobrepor na mesma voz.
  const res = segmentarNotasPorCompasso(
    [
      { step: 0, dur: 8, midi: 60 },
      { step: 2, dur: 2, midi: 64 },
      { step: 14, dur: 4, midi: 67 }, // atravessa do compasso 0 para o 1 (16 passos/compasso)
    ],
    16,
    2,
  );

  assert.equal(res.length, 2);
  assert.equal(res[0].lanes.length, 2);
  assert.equal(res[0].lanes[0][0].midi, undefined);
  assert.deepEqual(res[0].lanes[0][0].midis, [60]);
  assert.deepEqual(res[0].lanes[1][0].midis, [64]);

  // Atravessamento de barra cria segmento com tie "start" no compasso 0 e "stop" no compasso 1.
  const ultimoComp0 = res[0].lanes[0][res[0].lanes[0].length - 1];
  assert.equal(ultimoComp0.step, 14);
  assert.equal(ultimoComp0.dur, 2);
  assert.equal(ultimoComp0.ties[0], "start");

  const primeiroComp1 = res[1].lanes[0][0];
  assert.equal(primeiroComp1.step, 0);
  assert.equal(primeiroComp1.dur, 2);
  assert.equal(primeiroComp1.ties[0], "stop");
});

test("decomporDuracaoNota quebra durações compostas preservando os ticks", async () => {
  const { decomporDuracaoNota, TICKS_POR_TEMPO } = await import("./scoreViewConversion.js");

  const partes = decomporDuracaoNota(5, 4); // 5 passos = semínima (4) + semicolcheia (1)
  assert.equal(partes.length, 2);
  assert.equal(partes[0].duration, "q");
  assert.equal(partes[1].duration, "16");
  const soma = partes.reduce((acc, p) => acc + p.ticks, 0);
  assert.equal(soma, Math.round((5 * TICKS_POR_TEMPO) / 4));
});
