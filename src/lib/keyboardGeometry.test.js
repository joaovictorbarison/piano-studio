import test from "node:test";
import assert from "node:assert/strict";

import {
  BLACK_KEY_WIDTH_RATIO,
  MAX_WHITE_KEYS,
  MIN_VISIBLE_WHITE_KEYS,
  PIANO_KEY_WIDTH,
  buildKeys,
  buildKeysForWhiteCount,
  geometriaDoTeclado,
  maxStartMidi,
  teclasVisiveis,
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

test("geometriaDoTeclado: largura proporcional ao container, sem teto de largura", () => {
  // Saída é sempre % do container: nenhuma medida em px, nenhuma largura
  // máxima. Independente do tamanho real do teclado, a soma fecha em 100%.
  for (const [startMidi, octaves] of [
    [48, 2],
    [21, 4],
    [24, 5],
    [21, 7], // piano inteiro A0..C8
  ]) {
    const { whiteKeys, blackKeys } = buildKeys(startMidi, octaves);
    const g = geometriaDoTeclado(whiteKeys, blackKeys);
    const total = whiteKeys.length;

    // Sem teto: larguraBranca = (100 - vãos de borda) / total.
    const esperada = (100 - g.recuoEsquerdo - g.recuoDireito) / total;
    assert.ok(Math.abs(g.larguraBranca - esperada) < 1e-9, `${startMidi}/${octaves}`);

    // Proporção preta/branca constante.
    assert.ok(
      Math.abs(g.larguraPreta - (BLACK_KEY_WIDTH_RATIO / total) * 100) < 1e-9,
      `${startMidi}/${octaves}`,
    );

    // Última branca + largura fecha em 100% (menos vão direito).
    const ultima = g.posicaoBranca(total - 1);
    const inicioUltima = parseFloat(ultima);
    assert.ok(
      Math.abs(inicioUltima + g.larguraBranca - (100 - g.recuoDireito)) < 1e-9,
      `${startMidi}/${octaves}`,
    );
  }
});

test("geometriaDoTeclado: alinhamento notas↔teclado (posicaoBranca/posicaoPreta casam com a tecla)", () => {
  const { whiteKeys, blackKeys } = buildKeys(48, 2);
  const g = geometriaDoTeclado(whiteKeys, blackKeys);
  const total = whiteKeys.length;

  // Tecla branca i: início = recuoEsquerdo + i*larguraBranca; a nota caindo
  // sobre ela usa o mesmo `left` e `width` = larguraBranca.
  whiteKeys.forEach((midi, index) => {
    const inicio = parseFloat(g.posicaoBranca(index));
    assert.ok(Math.abs(inicio - (g.recuoEsquerdo + index * g.larguraBranca)) < 1e-9, `branca ${midi}`);
    assert.ok(Math.abs(inicio + g.larguraBranca - (g.recuoEsquerdo + (index + 1) * g.larguraBranca)) < 1e-9);
  });

  // Tecla preta: centrada na fronteira entre brancas; nota preta caindo
  // usa mesmo `left`/`width`; centro == aresta entre as duas brancas.
  for (const { midi, whitesBefore } of blackKeys) {
    const leftStr = g.posicaoPreta(whitesBefore);
    const fronteira = g.recuoEsquerdo + whitesBefore * g.larguraBranca;

    let leftPx;
    if (leftStr.endsWith("%")) {
      leftPx = parseFloat(leftStr);
    } else {
      // calc(fronteira% - metadePreta%)
      const m = leftStr.match(/calc\(([-\d.]+)% - ([-\d.]+)%\)/);
      assert.ok(m, `posicaoPreta parseável: ${leftStr}`);
      leftPx = parseFloat(m[1]) - parseFloat(m[2]);
    }

    // Bordas especiais: encostada no começo/fim.
    if (whitesBefore === 0) {
      assert.ok(Math.abs(leftPx - 0) < 1e-9, `preta ${midi} borda esquerda`);
    } else if (whitesBefore === total) {
      assert.ok(Math.abs(leftPx - (100 - g.larguraPreta)) < 1e-9, `preta ${midi} borda direita`);
    } else {
      // Centro da preta == fronteira entre brancas.
      assert.ok(Math.abs(leftPx + g.larguraPreta / 2 - fronteira) < 1e-9, `preta ${midi} centrada`);
    }
  }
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

// ---- teclasVisiveis: largura → contagem de brancas ------------------------

test("teclasVisiveis: largura inválida/zero usa o padrão de 2 oitavas a 28 px", () => {
  for (const largura of [0, -10, Number.NaN, undefined, null, "x"]) {
    assert.deepEqual(teclasVisiveis(largura), {
      keyWidth: PIANO_KEY_WIDTH,
      whiteCount: MIN_VISIBLE_WHITE_KEYS,
    });
  }
});

test("teclasVisiveis: telas estreitas mantêm 14 brancas e encolhem a tecla", () => {
  const caso = teclasVisiveis(312);
  assert.equal(caso.whiteCount, 14);
  assert.ok(Math.abs(caso.keyWidth - 312 / 14) < 1e-9);
});

test("teclasVisiveis: a partir de 392 px a tecla fica fixa em 28 px e entram mais oitavas", () => {
  assert.deepEqual(teclasVisiveis(392), { keyWidth: 28, whiteCount: 14 });
  assert.deepEqual(teclasVisiveis(744), { keyWidth: 28, whiteCount: 26 });
  assert.deepEqual(teclasVisiveis(984), { keyWidth: 28, whiteCount: 35 });
  assert.deepEqual(teclasVisiveis(1464), { keyWidth: 28, whiteCount: 52 });
});

test("teclasVisiveis: nunca passa do piano inteiro (52 brancas)", () => {
  assert.equal(teclasVisiveis(4000).whiteCount, MAX_WHITE_KEYS);
  assert.equal(MAX_WHITE_KEYS, 52);
});

test("teclasVisiveis: largura real da branca fica entre 28 e 29 px no desktop", () => {
  for (const largura of [392, 744, 984, 1464]) {
    const { whiteCount } = teclasVisiveis(largura);
    const px = largura / whiteCount;
    assert.ok(px >= 28 && px < 29, `${largura}: ${px}`);
  }
});

// ---- buildKeysForWhiteCount: faixa por contagem de brancas ----------------

test("buildKeysForWhiteCount: começo em branca equivale ao buildKeys por oitavas", () => {
  assert.deepEqual(buildKeysForWhiteCount(48, 14), buildKeys(48, 2));
});

test("buildKeysForWhiteCount: conta exata de brancas e pretas entre elas", () => {
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(60, 14);
  assert.equal(whiteKeys.length, 14);
  assert.equal(whiteKeys[0], 60); // C4
  assert.equal(whiteKeys.at(-1), 83); // B5
  assert.equal(blackKeys.length, 10);
  assert.deepEqual(blackKeys[0], { midi: 61, whitesBefore: 1 });
});

test("buildKeysForWhiteCount: piano inteiro A0–C8 = 52 brancas e 36 pretas", () => {
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(21, 52);
  assert.equal(whiteKeys.length, 52);
  assert.equal(whiteKeys[0], 21);
  assert.equal(whiteKeys.at(-1), 108);
  assert.equal(blackKeys.length, 36);
});

test("buildKeysForWhiteCount: faixa no topo termina em C8 sem passar dele", () => {
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(86, 14);
  assert.equal(whiteKeys.length, 14);
  assert.equal(whiteKeys.at(-1), 108);
  assert.ok(blackKeys.every((k) => k.midi < 108));
});

test("buildKeysForWhiteCount: contagem inválida usa 14; acima do disponível para no topo", () => {
  assert.equal(buildKeysForWhiteCount(60, 0).whiteKeys.length, 14);
  assert.equal(buildKeysForWhiteCount(60, Number.NaN).whiteKeys.length, 14);
  const topo = buildKeysForWhiteCount(60, 999);
  assert.ok(topo.whiteKeys.length <= 52);
  assert.equal(topo.whiteKeys.at(-1), 108);
});

// ---- maxStartMidi: limite para a faixa caber até C8 ----------------------

test("maxStartMidi: devolve a primeira branca que ainda cabe até C8", () => {
  assert.equal(maxStartMidi(14), 86); // D6
  assert.equal(maxStartMidi(35), 50); // D3
  assert.equal(maxStartMidi(52), 21); // A0
  assert.equal(maxStartMidi(1), 108); // C8
});

test("maxStartMidi: inválido não restringe (A0)", () => {
  assert.equal(maxStartMidi(0), 21);
  assert.equal(maxStartMidi(Number.NaN), 21);
});

test("maxStartMidi: com o início máximo, a faixa tem exatamente N brancas até C8", () => {
  for (const n of [14, 21, 35, 52]) {
    const inicio = maxStartMidi(n);
    const { whiteKeys } = buildKeysForWhiteCount(inicio, n);
    assert.equal(whiteKeys.length, n, `n=${n}`);
    assert.equal(whiteKeys.at(-1), 108);
  }
});
