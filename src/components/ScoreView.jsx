/**
 * Pentagrama do padrão (motor de partitura — Lote 1).
 *
 * Desenha o grand staff de um padrão com o VexFlow 5: pentagrama de sol
 * (mão direita) acima e de fá (mão esquerda) abaixo, com armadura, compasso
 * de tempo, cifres de acorde, ligaduras e a marcação "Swing".
 *
 * O resto da aplicação não sabe que o VexFlow existe: a assinatura é pura e
 * os dados vêm de `patternToStaff(pattern)`. Toda a lógica específica do
 * VexFlow fica contida neste arquivo.
 *
 * @param {Object} props
 * @param {Object} props.pattern O padrão (modelo do app).
 * @param {Object} props.staff Saída de `patternToStaff(pattern)`.
 * @param {number[]} [props.highlight] Alturas MIDI a acender (âmbar do app).
 */

import { useEffect, useRef, useState } from "react";

import {
  Annotation,
  Barline,
  ChordSymbol,
  ChordSymbolVerticalJustify,
  Font,
  Formatter,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  StaveTie,
  Voice,
} from "vexflow/core";

import { beatsPerBar, patternSwings } from "../lib/pattern.js";

/** Cor da nota que está soando — âmbar do app (amber-500). */
const HIGHLIGHT_COLOR = "#f59e0b";

/** Cor das linhas do pentagrama e das notas no tema escuro (slate-400). */
const STROKE_COLOR = "#a1a1aa";

/** Ticks de uma nota inteira no VexFlow (RESOLUTION = 16384). */
const TICKS_NOTA_INTEIRA = 16384;

/** Ticks de um tempo (nota de quarta = 16384 / 4). */
const TICKS_POR_TEMPO = TICKS_NOTA_INTEIRA / 4;

/** Fonte Bravura servida localmente (offline-first, nunca CDN). */
const BRAVURA_URL = "/fonts/bravura.woff2";

/** Largura reservada para cada compasso no pentagrama rolável. */
const LARGURA_POR_COMPASSO = 200;

/** Altura do desenho (dois pentagramas + margens). */
const ALTURA = 220;

/**
 * Converte `dur` (em passos) para a duração e os ticks do VexFlow.
 *
 * Um passo é 1/stepsPerBeat de um tempo (batida). Uma nota inteira são 4
 * tempos, ou seja, 4 × stepsPerBeat passos. O VexFlow expressa a duração
 * com uma string ("w", "h", "q", "8", "16"…) e os ticks são
 * `tempos × 4096` (um tempo = um quarto de nota inteira).
 *
 * @param {number} dur Duração em passos.
 * @param {number} stepsPerBeat Passos por tempo (batida).
 * @returns {{ duration: string, ticks: number }}
 */
function durParaVexflow(dur, stepsPerBeat) {
  const spb = Number(stepsPerBeat) || 4;
  const tempos = dur / spb; // quantos tempos (notas de quarta) duram
  const ticks = tempos * TICKS_POR_TEMPO;

  let duration;
  if (tempos >= 4) duration = "w";
  else if (tempos >= 2) duration = "h";
  else if (tempos >= 1) duration = "q";
  else if (tempos >= 0.5) duration = "8";
  else if (tempos >= 0.25) duration = "16";
  else if (tempos >= 0.125) duration = "32";
  else duration = "16";

  return { duration, ticks };
}

/** Converte um número MIDI na clave do VexFlow ("c/5", "f#/3"…). */
function midiParaChave(midi) {
  const nomes = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];
  const m = Math.round(Number(midi));
  const oitava = Math.floor(m / 12);
  return `${nomes[((m % 12) + 12) % 12]}/${oitava}`;
}

/** Converte a tonalidade do staff na especificação de armadura do VexFlow. */
function chaveParaVexflow(key) {
  if (!key || !key.tonic) return null;
  const tonic = String(key.tonic);
  return key.mode === "minor" ? `${tonic}m` : tonic;
}

export function ScoreView({ pattern, staff, highlight = [] }) {
  const container = useRef(null);
  const [fontReady, setFontReady] = useState(false);

  // Espera a fonte Bravura carregar antes de desenhar, para o primeiro
  // quadro não sair com glifos de fallback (armadilha 1 do spike).
  useEffect(() => {
    let cancelado = false;

    (async () => {
      try {
        // Carrega a fonte localmente (offline-first, nunca CDN).
        await Font.load("Bravura", BRAVURA_URL);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn("ScoreView: não foi possível carregar a fonte Bravura", err);
      }
      if (!cancelado) setFontReady(true);
    })();

    return () => {
      cancelado = true;
    };
  }, []);

  // Desenha depois da fonte pronta. O VexFlow escreve direto no DOM, então o
  // container é limpo antes de cada desenho para não acumular SVGs com o
  // StrictMode do React 19 (armadilha do React, não do VexFlow).
  useEffect(() => {
    if (!fontReady) return undefined;

    const elemento = container.current;
    if (!elemento) return undefined;

    desenhar(elemento, pattern, staff, highlight);

    return () => {
      elemento.innerHTML = "";
    };
  }, [fontReady, pattern, staff, highlight]);

  return (
    <div
      ref={container}
      className="relative w-full overflow-x-auto bg-slate-950 border border-slate-800 rounded-lg"
      style={{ minHeight: ALTURA }}
    />
  );
}

/**
 * Desenha o pentagrama no container do DOM.
 *
 * @param {HTMLElement} elemento Container que recebe o SVG do VexFlow.
 * @param {Object} pattern O padrão (modelo do app).
 * @param {Object} staff Saída de `patternToStaff(pattern)`.
 * @param {number[]} highlight Alturas MIDI a acender.
 */
function desenhar(elemento, pattern, staff, highlight) {
  elemento.innerHTML = "";

  const stepsPerBeat = Number(pattern?.stepsPerBeat) || 4;
  const timeSignature = staff?.timeSignature || "4/4";
  const bpmPorCompasso = beatsPerBar(timeSignature);
  const stepsPorCompasso = bpmPorCompasso * stepsPerBeat;
  const totalCompassos = Math.max(Number(pattern?.bars) || 1, 1);
  const largura = Math.max(totalCompassos * LARGURA_POR_COMPASSO, 400);

  const renderer = new Renderer(elemento, Renderer.Backends.SVG);
  renderer.resize(largura, ALTURA);
  const ctx = renderer.getContext();
  ctx.setFillStyle(STROKE_COLOR);
  ctx.setStrokeStyle(STROKE_COLOR);

  // Dois pentagramas: sol acima (mão direita), fá abaixo (mão esquerda).
  const superior = new Stave(0, 0, largura);
  const inferior = new Stave(0, 90, largura);
  superior.setContext(ctx);
  inferior.setContext(ctx);

  superior.addClef("treble").addTimeSignature(timeSignature);
  inferior.addClef("bass").addTimeSignature(timeSignature);

  const chave = chaveParaVexflow(staff?.key);
  if (chave) {
    superior.addKeySignature(chave);
    inferior.addKeySignature(chave);
  }

  superior.draw();
  inferior.draw();

  // Chave de agrupamento (brace) une os dois pentagramas.
  new StaveConnector(superior, inferior)
    .setType(StaveConnector.type.BRACE)
    .setContext(ctx)
    .draw();

  const destaques = new Set(highlight);
  const entradas = []; // { hand, step, midi, tie, staveNote }

  /**
   * Constrói uma voz (uma mão) e registra cada nota para ligaduras/cifras.
   *
   * @param {{hand: string, notes: Array<{step: number, dur: number, midi: number|null, tie: string|null}>}|undefined} entradaStaff
   * @param {"treble"|"bass"} clef
   * @returns {Voice}
   */
  function construirVoz(entradaStaff, clef) {
    const voz = new Voice({
      numBeats: totalCompassos * bpmPorCompasso,
      beatValue: 4,
    }).setStrict(false);
    const tickables = [];

    for (const nota of entradaStaff?.notes || []) {
      const { duration } = durParaVexflow(nota.dur, stepsPerBeat);
      const chaves = nota.midi !== null ? [midiParaChave(nota.midi)] : [];
      const notaStave = new StaveNote({ keys: chaves, duration, clef, autoStem: true });

      // Acende a nota que está soando — o estilo deve ser aplicado ANTES do desenho.
      if (nota.midi !== null && destaques.has(nota.midi)) {
        notaStave.setStyle({
          fillStyle: HIGHLIGHT_COLOR,
          strokeStyle: HIGHLIGHT_COLOR,
        });
        notaStave.setKeyStyle(0, {
          fillStyle: HIGHLIGHT_COLOR,
          strokeStyle: HIGHLIGHT_COLOR,
        });
        notaStave.setStemStyle({
          fillStyle: HIGHLIGHT_COLOR,
          strokeStyle: HIGHLIGHT_COLOR,
        });
      }

      entradas.push({
        hand: entradaStaff.hand,
        step: nota.step,
        midi: nota.midi,
        tie: nota.tie,
        staveNote: notaStave,
      });
      tickables.push(notaStave);
    }

    voz.addTickables(tickables);
    return voz;
  }

  const esquerda = staff?.staves?.[0]; // hand: "left"
  const direita = staff?.staves?.[1]; // hand: "right"

  const vozEsquerda = construirVoz(esquerda, "bass");
  const vozDireita = construirVoz(direita, "treble");

  // --- Modificadores nas notas ANTES de formatar e desenhar ---

  // Cifres de acorde acima do pentagrama (mão direita por preferência).
  for (const cifra of staff?.chords || []) {
    const entrada =
      entradas.find((e) => e.step === cifra.step) ||
      entradas.find((e) => e.hand === "right" && e.step >= cifra.step) ||
      entradas.find((e) => e.step >= cifra.step);
    if (!entrada) continue;

    const simbolo = new ChordSymbol().addText(cifra.symbol);
    simbolo.setVertical(ChordSymbolVerticalJustify.TOP);
    entrada.staveNote.addModifier(simbolo, 0);
  }

  // Marcação "Swing" acima do primeiro compasso, quando o padrão tem swing.
  if (patternSwings(pattern)) {
    const primeiraNota = entradas.find((e) => e.hand === "right") ?? entradas[0];
    if (primeiraNota) {
      const swing = new Annotation("Swing");
      swing.setVerticalJustification(Annotation.VerticalJustify.TOP);
      swing.setJustification(Annotation.HorizontalJustify.LEFT);
      primeiraNota.staveNote.addModifier(swing, 0);
    }
  }

  // Um só Formatter para as duas vozes: alinha as mãos na horizontal.
  const formatter = new Formatter();
  formatter.joinVoices([vozDireita, vozEsquerda]);
  formatter.format([vozDireita, vozEsquerda], largura, {
    context: ctx,
    stave: superior,
  });

  // Desenha cada voz no seu pentagrama (armadilha 3: sem Formatter.draw()).
  vozDireita.setContext(ctx).setStave(superior).draw();
  vozEsquerda.setContext(ctx).setStave(inferior).draw();

  // Barras de compasso entre compassos (depois de formatar, para saber o x).
  for (let compasso = 1; compasso < totalCompassos; compasso++) {
    const limite = compasso * stepsPorCompasso;
    const primeiraDoCompasso = entradas
      .filter((e) => e.step >= limite && e.step < limite + stepsPorCompasso)
      .sort((a, b) => a.step - b.step)[0];
    if (primeiraDoCompasso) {
      const xBarra = primeiraDoCompasso.staveNote.getAbsoluteX() - 12;
      new Barline(Barline.type.SINGLE).drawVerticalBar(superior, xBarra, false);
      new Barline(Barline.type.SINGLE).drawVerticalBar(inferior, xBarra, false);
    }
  }

  // Ligaduras: emparelha "start" com "stop" dentro de cada mão.
  for (const hand of ["left", "right"]) {
    const starts = entradas.filter((e) => e.hand === hand && e.tie === "start");
    const stops = entradas.filter((e) => e.hand === hand && e.tie === "stop");
    for (let i = 0; i < Math.min(starts.length, stops.length); i++) {
      const ligadura = new StaveTie({
        firstNote: starts[i].staveNote,
        lastNote: stops[i].staveNote,
        firstIndexes: [0],
        lastIndexes: [0],
      });
      ligadura.setContext(ctx).draw();
    }
  }
}
