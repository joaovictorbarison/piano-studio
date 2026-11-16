import test from "node:test";
import assert from "node:assert/strict";

import {
  buildKeys,
  geometriaDoTeclado,
} from "./keyboardGeometry.js";

test("buildKeys(48, 2) devolve 14 brancas (C3..B4), 10 pretas", () => {
  const { whiteKeys, blackKeys } = buildKeys(48, 2);

  assert.equal(whiteKeys.length, 14);
  assert.equal(blackKeys.length, 10);
  assert.deepEqual(whiteKeys.slice(0, 3), [48, 50, 52]);
  assert.deepEqual(whiteKeys.at(-1), 71);
});

test("buildKeys marca corretamente as pretas entre as brancas", () => {
  const { blackKeys } = buildKeys(48, 2);

  // C#3 (49) fica depois de 1 branca (C3 = 48).
  assert.deepEqual(blackKeys[0], { midi: 49, whitesBefore: 1 });
  // D#3 (51) depois de 2 brancas.
  assert.deepEqual(blackKeys[1], { midi: 51, whitesBefore: 2 });
});

test("geometriaDoTeclado: intervalo começando/terminando em branca sem vãos", () => {
  const { whiteKeys, blackKeys } = buildKeys(48, 2);
  const geometria = geometriaDoTeclado(whiteKeys, blackKeys);

  const larguraPretaEsperada = (0.6 / 14) * 100;
  const larguraBrancaEsperada = 100 / 14;

  assert.ok(Math.abs(geometria.larguraPreta - larguraPretaEsperada) < 1e-9);
  assert.equal(geometria.recuoEsquerdo, 0);
  assert.equal(geometria.recuoDireito, 0);
  assert.ok(Math.abs(geometria.larguraBranca - larguraBrancaEsperada) < 1e-9);
});

test("geometriaDoTeclado: preta centralizada na fronteira entre brancas", () => {
  const { whiteKeys, blackKeys } = buildKeys(48, 2);
  const geometria = geometriaDoTeclado(whiteKeys, blackKeys);

  const larguraPreta = (0.6 / 14) * 100;
  const larguraBranca = 100 / 14;

  // C#3 (whitesBefore 1): fronteira após a 1ª branca.
  const fronteira = 1 * larguraBranca;
  assert.equal(
    geometria.posicaoPreta(1),
    `calc(${fronteira}% - ${larguraPreta / 2}%)`,
  );
});

test("geometriaDoTeclado: preta encostada na borda quando não há branca antes", () => {
  // Começa em C#3 (49): a primeira preta não tem branca antes dela.
  const { whiteKeys, blackKeys } = buildKeys(49, 2);
  const geometria = geometriaDoTeclado(whiteKeys, blackKeys);

  assert.ok(geometria.recuoEsquerdo > 0);
  assert.equal(geometria.posicaoPreta(0), "0%");
});

test("geometriaDoTeclado: preta encostada na borda direita quando é a última", () => {
  // Intervalo que termina numa preta (sem brancas depois dela).
  const whiteKeys = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71];
  const blackKeys = [
    { midi: 49, whitesBefore: 1 },
    { midi: 51, whitesBefore: 2 },
    { midi: 54, whitesBefore: 3 },
    { midi: 56, whitesBefore: 4 },
    { midi: 58, whitesBefore: 5 },
    { midi: 61, whitesBefore: 7 },
    { midi: 63, whitesBefore: 8 },
    { midi: 66, whitesBefore: 9 },
    { midi: 68, whitesBefore: 10 },
    { midi: 70, whitesBefore: 11 },
    // Última preta sem branca depois: encosta na borda direita.
    { midi: 73, whitesBefore: whiteKeys.length },
  ];
  const geometria = geometriaDoTeclado(whiteKeys, blackKeys);

  assert.ok(geometria.recuoDireito > 0);
  assert.equal(
    geometria.posicaoPreta(whiteKeys.length),
    `calc(100% - ${geometria.larguraPreta}%)`,
  );
});
