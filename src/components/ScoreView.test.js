import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { midiParaChave, durParaVexflow } from "../lib/scoreViewConversion.js";

/** Ticks de um tempo (nota de quarta) no VexFlow (RESOLUTION 16384 / 4). */
const TICKS_POR_TEMPO = 16384 / 4;

test("midiParaChave usa notação científica (C4 = MIDI 60 = c/4)", () => {
  assert.equal(midiParaChave(21), "a/0"); // A0
  assert.equal(midiParaChave(36), "c/2"); // C2
  assert.equal(midiParaChave(60), "c/4"); // C4 (Dó central)
  assert.equal(midiParaChave(108), "c/8"); // C8
});

test("midiParaChave escreve sustenidos com '#'", () => {
  assert.equal(midiParaChave(61), "c#/4");
  assert.equal(midiParaChave(62), "d/4");
});

test("durParaVexflow preserva o comprimento (4/4, stepsPerBeat: 4)", () => {
  // 16 passos = 1 compasso inteiro de 4 batidas → nota inteira "w"
  assert.deepEqual(durParaVexflow(16, 4), {
    duration: "w",
    ticks: 4 * TICKS_POR_TEMPO,
    dots: 0,
  });
  // 12 passos = 3 batidas → dóção pontuada "h" com 1 ponto
  assert.deepEqual(durParaVexflow(12, 4), {
    duration: "h",
    ticks: 3 * TICKS_POR_TEMPO,
    dots: 1,
  });
  // 6 passos = 1,5 batidas → íada pontuada "q" com 1 ponto
  assert.deepEqual(durParaVexflow(6, 4), {
    duration: "q",
    ticks: Math.round(1.5 * TICKS_POR_TEMPO),
    dots: 1,
  });
  // 4 passos = 1 batida → íada "q"
  assert.deepEqual(durParaVexflow(4, 4), {
    duration: "q",
    ticks: 1 * TICKS_POR_TEMPO,
    dots: 0,
  });
  // 1 passo = 0,25 batidas → semicolcheia "16"
  assert.deepEqual(durParaVexflow(1, 4), {
    duration: "16",
    ticks: Math.round(0.25 * TICKS_POR_TEMPO),
    dots: 0,
  });
});

test("durParaVexflow soma o compasso inteiro (passos → batidas)", () => {
  // Compasso de 4/4: 16 passos de dur: 1 cada = 4 batidas no total.
  let soma = 0;
  for (let i = 0; i < 16; i++) {
    soma += durParaVexflow(1, 4).ticks;
  }
  assert.equal(soma, 4 * TICKS_POR_TEMPO);

  // Compasso de 3/4: 12 passos de dur: 1 cada = 3 batidas no total.
  soma = 0;
  for (let i = 0; i < 12; i++) {
    soma += durParaVexflow(1, 4).ticks;
  }
  assert.equal(soma, 3 * TICKS_POR_TEMPO);
});


test("ScoreView realça nota inteira via applyNoteHighlight + isNoteHighlighted", () => {
  // ScoreView.jsx é JSX (não importável em node:test puro); verificamos a
  // ligação do efeito de recolor com o helper puro e as cores exatas.
  const src = readFileSync(new URL("./ScoreView.jsx", import.meta.url), "utf8");

  // Realce laranja exato + tinta de repouso exata.
  assert.match(src, /HIGHLIGHT_COLOR = "#f59e0b"/);
  assert.match(src, /STROKE_COLOR = "#1f2937"/);
  // Usa o helper puro para casar a nota e recolorir a nota inteira.
  assert.match(src, /applyNoteHighlight\(/);
  assert.match(src, /isNoteHighlighted\(/);
  assert.match(src, /getSVGElement/);
  // Rebuild do VexFlow não é acoplado ao highlight: efeito separado.
  assert.doesNotMatch(src, /querySelectorAll\("path, rect, ellipse"\)/);

  // O mapa passo→X ganha as bordas da pauta (início/fim): sem isso a linha
  // congela no último ataque e não chega ao fim do trecho.
  assert.match(src, /completarStepX\(stepX,/);
  assert.match(src, /totalSteps\(pattern\)/);
});
