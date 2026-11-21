/**
 * Spike da Fase 5 — partitura estática com VexFlow
 * (renderiza o staff do padrão escolhido do catálogo).
 *
 * Deixa ver como fica o staff do padrão do app (Escala de Dó, arpejos,
 * acordes, levadas) renderizado pelo VexFlow — é o espelho da Fase 5:
 * a partitura estática do exercício.
 *
 * Deixa verificar a convenção de pitch: `patternToStaff` devolve
 * `midi` (altura MIDI) — o spike mapeia `midi` → staff pitch do VexFlow
 * (`c/4` = C4 = 60).
 */

import { useEffect, useRef } from "react";
import { Formatter, Renderer, Stave, StaveNote, Voice } from "vexflow";
import { PATTERN_CATALOG } from "../data/patterns/index.js";
import { patternToStaff } from "../lib/patternViews.js";

const { Backends } = Renderer;

/** Nomes das alterações no formato do VexFlow (`c/4`, `f#4`...). */
const NOMES = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];

/**
 * Mapeia altura MIDI → pitch do staff do VexFlow.
 *
 * @param {number} midi
 * @returns {string} exemplo: `c/4`, `f#4`.
 */
function pitchDoVex(midi) {
  const indice = ((midi % 12) + 12) % 12;
  const oitava = Math.floor(midi / 12) - 1;

  return `${NOMES[indice]}/${oitava}`;
}

/**
 * Código da duração no formato do VexFlow. Códigos válidos na V5:
 * `w`(whole/1), `h`(half/2), `q`(quarter/4), `16`(16th), `32`...
 * O `dur` do `patternToStaff` é em passos — o Escala de Dó usa dur 2
 * (metade do passo de semínima de um compasso de 4/4 → semínima).
 */
function durCode(dur) {
  return { 1: "w", 2: "h", 3: "q", 4: "q", 8: "16", 16: "16" }[dur] ?? "q";
}

/**
 * Voice em modo STRICT deve consumir exatamente seu total de ticks
 * (`isComplete`): `total = numBeats × beatValue × 1024` na V5, e os
 * ticks por nota vêm de `nota.getTicks()`. Para o Escala de Dó:
 * 15 notas `h` (8192 tiques) = 122880 → numBeats 30 com beatValue 4.
 */
function numBeatsPara(notes) {
  const total = notes.reduce(
    (soma, nota) => soma + nota.getTicks().numerator / nota.getTicks().denominator,
    0,
  );

  return Math.ceil(total / (4 * 1024));
}

/** Largura do stave e tamanho do SVG (precisa ser maior que o stave). */
const STAFF_WIDTH = 920;
const STAFF_HEIGHT = 140;
const SVG_WIDTH = 960;

export function SpikeF5Staff() {
  const rootRef = useRef(null);

  const pattern = PATTERN_CATALOG[0];
  const staff = patternToStaff(pattern);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.innerHTML = "";

    const renderer = new Renderer(root, Backends.SVG);
    const context = renderer.getContext();

    // O SVG do VexFlow não recebe width/height do framework — vem o
    // default do SVG (300×150). Sem isso o staff de 740px fica cortado.
    const svg = context.svg;
    svg.setAttribute("width", String(SVG_WIDTH));
    svg.setAttribute("height", String(STAFF_HEIGHT));

    // Um staff por voz (pode ser 1–2): deixa verificar — o Escala de Dó
    // toca só mão direita; o piano tem 2 linhas quando a leitura
    // cruza staff, mas o basicamento do spike é 1 staff.
    // NOTE: os modifiers (clava, armadura, compasso) devem ser adicionados
    // ANTES do draw() — o draw() desenha apenas o que foi adicionado antes.
    const stave = new Stave(0, 10, STAFF_WIDTH);
    stave.setContext(context);
    stave.addClef("treble");
    stave.addKeySignature(staff.key.tonic ?? "C");
    stave.addTimeSignature(staff.timeSignature);
    stave.draw();

    const notas = staff.staves[1].notes.map(
      (n) =>
        new StaveNote({
          keys: [pitchDoVex(n.midi)],
          duration: durCode(n.dur),
        }),
    );
    const voice = new Voice({
      numBeats: numBeatsPara(notas),
      beatValue: 4,
    });
    voice.setStave(stave);
    voice.addTickables(notas);
    new Formatter().joinVoices([voice]).format([voice], STAFF_WIDTH - 30);
    voice.draw(context);

    // A barra final padrão do V5 é invisível (fill: none, stroke: none)
    // — seta o preencho para ficar um sinal de encerramento visível.
    for (const rect of root.querySelectorAll("rect")) {
      const x = Number(rect.getAttribute("x") ?? 0);
      if (x >= STAFF_WIDTH - 10) rect.setAttribute("fill", "#444");
    }

    return undefined;
  }, [staff]);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
      <h2 className="text-xl font-bold text-slate-100">
        {pattern.title} (spike da Fase 5)
      </h2>
      <div
        ref={rootRef}
        className="min-h-[130px] rounded-lg border border-slate-300/30 bg-white"
      />
    </div>
  );
}
