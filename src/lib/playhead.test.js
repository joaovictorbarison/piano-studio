import test from "node:test";
import assert from "node:assert/strict";

import { cursorXForStep, completarStepX } from "./playhead.js";

/** Mapa uniforme: cada passo inteiro a `pxPorPasso` px do anterior. */
function mapaUniforme(totalPassos, pxPorPasso, inicio = 0) {
  const m = new Map();
  for (let s = 0; s < totalPassos; s += 1) m.set(s, inicio + s * pxPorPasso);
  return m;
}

// ---- vazio → null ---------------------------------------------------------

test("cursorXForStep: mapa vazio devolve null", () => {
  assert.equal(cursorXForStep(new Map(), 3), null);
});

test("cursorXForStep: sem mapa devolve null", () => {
  assert.equal(cursorXForStep(null, 3), null);
  assert.equal(cursorXForStep(undefined, 3), null);
});

test("cursorXForStep: totalSteps opcional não muda o vazio→null", () => {
  assert.equal(cursorXForStep(new Map(), 3, 32), null);
});

// ---- sem arredondar -------------------------------------------------------

test("cursorXForStep: currentStep fracionário NÃO arredonda", () => {
  const stepX = mapaUniforme(4, 10); // 0→0,1→10,2→20,3→30

  // 1.3 não vira 1 (nem 1.3 vira 1 com round) — interpola.
  assert.equal(cursorXForStep(stepX, 1.3), 13);
  // Em especial, nunca cai no inteiro vizinho.
  assert.notEqual(cursorXForStep(stepX, 1.3), 10);
  assert.notEqual(cursorXForStep(stepX, 1.3), 20);
});

test("cursorXForStep: currentStep 0.5 não arredonda para cima nem para baixo", () => {
  const stepX = mapaUniforme(4, 10);

  assert.equal(cursorXForStep(stepX, 0.5), 5);
});

// ---- interpolação linear contínua entre chaves inteiras -------------------

test("cursorXForStep: interpola entre stepX[n] e stepX[n+1]", () => {
  const stepX = mapaUniforme(4, 10);

  assert.equal(cursorXForStep(stepX, 1.5), 15); // metade entre 10 e 20
  assert.equal(cursorXForStep(stepX, 1.25), 12.5); // quarto entre 10 e 20
  assert.equal(cursorXForStep(stepX, 2.75), 27.5); // 3/4 entre 20 e 30
});

test("cursorXForStep: passos inteiros caem exatamente na chave", () => {
  const stepX = mapaUniforme(4, 10);

  assert.equal(cursorXForStep(stepX, 0), 0);
  assert.equal(cursorXForStep(stepX, 1), 10);
  assert.equal(cursorXForStep(stepX, 2), 20);
  assert.equal(cursorXForStep(stepX, 3), 30);
});

test("cursorXForStep: interpola pela distância real entre chaves (não só px=passo uniforme)", () => {
  // Espaçamento não-uniforme entre chaves inteiras (layout de duração variável).
  const stepX = new Map([
    [0, 0],
    [1, 10],
    [2, 50], // salto maior aqui
    [3, 60],
  ]);

  // Meio passo entre 1 e 2 → metade da distância real (10→50).
  assert.equal(cursorXForStep(stepX, 1.5), 30);
  // Meio passo entre 0 e 1.
  assert.equal(cursorXForStep(stepX, 0.5), 5);
  // Meio passo entre 2 e 3.
  assert.equal(cursorXForStep(stepX, 2.5), 55);
});

test("cursorXForStep: interpola por chaves ordenadas, independente da ordem de inserção", () => {
  const stepX = new Map([
    [2, 20],
    [0, 0],
    [1, 10],
  ]);

  assert.equal(cursorXForStep(stepX, 1.5), 15);
});

// ---- não acelera / não desacelera em stepping uniforme --------------------

test("cursorXForStep: stepping uniforme → Δx/Δt constante (não acelera/desacelera)", () => {
  const pxPorPasso = 24;
  const stepX = mapaUniforme(9, pxPorPasso); // 0..8 uniforme
  const dt = 0.1; // passo de tempo uniforme em passos
  // Velocidade constante = pxPorPasso px por passo; num intervalo dt → Δx = pxPorPasso * dt.
  const deltaEsperado = pxPorPasso * dt;

  const amostras = [];
  for (let t = 0; t <= 8 - dt + 1e-9; t += dt) {
    amostras.push(cursorXForStep(stepX, t));
  }

  // Move-se a velocidade constante: cada incremento de tempo → mesmo Δx.
  for (let i = 1; i < amostras.length; i += 1) {
    const dx = amostras[i] - amostras[i - 1];
    assert.ok(
      Math.abs(dx - deltaEsperado) < 1e-6,
      `Δx=${dx} não é constante (esperado ${deltaEsperado}) no índice ${i}`,
    );
  }
});

test("cursorXForStep: sem arredondar, meio-passos andam metade da distância (não trava-e-salta)", () => {
  const pxPorPasso = 10;
  const stepX = mapaUniforme(4, pxPorPasso);

  const em0 = cursorXForStep(stepX, 0);
  const emMeio = cursorXForStep(stepX, 0.5);
  const em1 = cursorXForStep(stepX, 1);

  // Não "trava" no inteiro e salta: meio passo = meia distância.
  assert.equal(emMeio - em0, pxPorPasso / 2);
  assert.equal(em1 - emMeio, pxPorPasso / 2);
});

// ---- bordas ---------------------------------------------------------------

test("cursorXForStep: currentStep antes do primeiro passo fica no primeiro", () => {
  const stepX = mapaUniforme(4, 10, 14); // começa em x=14

  assert.equal(cursorXForStep(stepX, -5), 14);
  assert.equal(cursorXForStep(stepX, 0), 14);
});

test("cursorXForStep: currentStep depois do último passo fica no último (não extrapola)", () => {
  const stepX = mapaUniforme(4, 10); // último = 3→30

  assert.equal(cursorXForStep(stepX, 99), 30);
  assert.equal(cursorXForStep(stepX, 3.9), 30); // clampa no último (sem chave 4)
});

test("cursorXForStep: currentStep não-finito devolve null (cai no fallback)", () => {
  const stepX = mapaUniforme(4, 10);

  assert.equal(cursorXForStep(stepX, Number.NaN), null);
  assert.equal(cursorXForStep(stepX, Number.POSITIVE_INFINITY), null);
});

test("cursorXForStep: totalSteps opcional não quebra quando currentStep passa do fim", () => {
  const stepX = mapaUniforme(4, 10);

  assert.equal(cursorXForStep(stepX, 99, 3), 30);
});

test("cursorXForStep: pausa (mesmo currentStep repetido) devolve mesma posição", () => {
  const stepX = mapaUniforme(4, 10);

  assert.equal(cursorXForStep(stepX, 1.7), cursorXForStep(stepX, 1.7));
});

// ---- completarStepX: bordas da pauta --------------------------------------

test("completarStepX: mapa esparso (só ataques) ganha início e fim da pauta", () => {
  // Um pentagrama real só registra X nos inícios de nota. Depois do último
  // ataque, `cursorXForStep` clampava e a linha congelava antes do fim.
  const stepX = new Map([
    [2, 100],
    [6, 300],
  ]);

  completarStepX(stepX, { inicioX: 20, fimX: 360, totalSteps: 8 });

  assert.equal(cursorXForStep(stepX, 0), 20);
  assert.equal(cursorXForStep(stepX, 4), 200); // interpola entre ataques reais
  assert.equal(cursorXForStep(stepX, 7), 330); // entre o último ataque e o fim
  assert.equal(cursorXForStep(stepX, 8), 360);
});

test("completarStepX: padrão de uma nota só continua andando até o fim", () => {
  const stepX = new Map([[0, 100]]);

  // Antes: 0..4 devolvia sempre 100 (linha imóvel o compasso inteiro).
  completarStepX(stepX, { inicioX: 20, fimX: 300, totalSteps: 4 });

  assert.equal(cursorXForStep(stepX, 2), 200);
  assert.equal(cursorXForStep(stepX, 4), 300);
});

test("completarStepX: não sobrescreve o X real de um ataque no passo 0", () => {
  const stepX = new Map([[0, 42]]);

  completarStepX(stepX, { inicioX: 20, fimX: 300, totalSteps: 4 });

  assert.equal(stepX.get(0), 42);
});

test("completarStepX: totalSteps inválido não inventa fim", () => {
  const stepX = new Map([[0, 10]]);

  completarStepX(stepX, { inicioX: 20, fimX: 300, totalSteps: Number.NaN });
  completarStepX(stepX, { inicioX: 20, fimX: 300, totalSteps: 0 });
  completarStepX(stepX, { inicioX: 20, fimX: 300, totalSteps: -4 });

  assert.equal(stepX.has(0), true);
  assert.equal(stepX.size, 1);
});

test("completarStepX: entradas inválidas não lançam", () => {
  assert.equal(completarStepX(null, { inicioX: 1, fimX: 2, totalSteps: 4 }), null);
  assert.equal(completarStepX(undefined), undefined);
  assert.doesNotThrow(() => completarStepX(new Map(), {}));
});
