/**
 * Pentagrama do padrão (motor de partitura — VexFlow 5).
 *
 * Desenha o grand staff de um padrão compasso a compasso: pentagrama de sol
 * (mão direita) acima e de fá (mão esquerda) abaixo, com armadura, compasso
 * de tempo, cifras de acorde, ligaduras, beams, acidentes e marcação "Swing".
 *
 * Suporta dois modos de layout:
 * - `"strip"` (padrão): tira horizontal contínua com rolagem automática
 *   acompanhando o `currentStep` (ou `progress`) durante a execução.
 * - `"page"`: partitura completa em múltiplos sistemas (linhas), estilo
 *   página impressa/PDF, ajustada à largura do container.
 */

import { useEffect, useRef, useState } from "react";

import {
  Accidental,
  Annotation,
  Barline,
  Beam,
  ChordSymbol,
  ChordSymbolVerticalJustify,
  Dot,
  Font,
  Formatter,
  Fraction,
  GhostNote,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  StaveTie,
  Voice,
} from "vexflow/core";

import {
  applyNoteHighlight,
  isNoteHighlighted,
} from "../lib/noteHighlight.js";
import { cursorXForStep, completarStepX } from "../lib/playhead.js";
import {
  beatsPerBar,
  patternSwings,
  totalSteps,
} from "../lib/pattern.js";
import {
  decomporDuracaoNota,
  decomporPassos,
  meterParaVoz,
  midiParaChave,
  segmentarNotasPorCompasso,
  TICKS_POR_TEMPO,
} from "../lib/scoreViewConversion.js";

/** Cor da nota que está soando / pendente — âmbar do app (amber-500). */
export const HIGHLIGHT_COLOR = "#f59e0b";

/** O "papel" do pentagrama — emula partitura impressa. */
const PAPER_BG = "#FDFCF8";

/** Tinta da pauta e das notas (escura sobre papel claro). */
const STROKE_COLOR = "#1f2937";

/** Fonte Bravura servida localmente (offline-first, nunca CDN). */
const BRAVURA_URL = "/fonts/bravura.woff2";

/** Altura de um sistema (dois pentagramas + margens). */
const ALTURA_SISTEMA = 225;

/** Espaço vertical entre sistemas no modo `"page"`. */
const ESPACO_SISTEMAS = 26;

/** Distância vertical entre clave de sol e clave de fá no mesmo sistema. */
const DISTANCIA_CLAVES = 92;

/** Margem esquerda para a chave (brace) do sistema. */
const MARGEM_ESQUERDA = 14;

/** Converte a tonalidade do staff na especificação de armadura do VexFlow. */
function chaveParaVexflow(key) {
  if (!key || !key.tonic) return null;
  const tonic = String(key.tonic);
  return key.mode === "minor" ? `${tonic}m` : tonic;
}

/** Estima a largura mínima necessária para um compasso não comprimir notas. */
function calcularLarguraCompasso(compDir, compEsq, temPreambulo, minLargura = 175) {
  const slotsDir = new Set(
    (compDir?.lanes || []).flat().map((g) => g.step),
  ).size;
  const slotsEsq = new Set(
    (compEsq?.lanes || []).flat().map((g) => g.step),
  ).size;
  const maxSlots = Math.max(slotsDir, slotsEsq, 2);
  const preambulo = temPreambulo ? 78 : 16;
  return Math.max(minLargura, preambulo + maxSlots * 34);
}

export function ScoreView({
  pattern,
  staff,
  highlight = [],
  highlightStep = null,
  progress = 0,
  currentStep = null,
  fluid = false,
  layout = "strip", // "strip" | "page"
}) {
  const observadaRef = useRef(null);
  const internaRef = useRef(null);
  const [larguraContainer, setLarguraContainer] = useState(null);
  const [fontReady, setFontReady] = useState(false);
  const [renderInfo, setRenderInfo] = useState({
    width: 400,
    height: ALTURA_SISTEMA,
    stepX: new Map(),
    noteElements: [],
  });
  const highlightKey = Array.isArray(highlight) ? highlight.join(",") : "";

  // Carrega a fonte Bravura localmente (offline-first).
  useEffect(() => {
    let cancelado = false;

    (async () => {
      try {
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

  // Mede a largura útil do container para scroll (strip) e quebra de linha (page).
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;

    const elemento = observadaRef.current;
    if (!elemento) return undefined;

    const observa = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect?.width;
        if (w && w > 0) setLarguraContainer(Math.floor(w));
      }
    });

    observa.observe(elemento);

    return () => observa.disconnect();
  }, []);

  useEffect(() => {
    if (!fontReady) return undefined;

    const elemento = internaRef.current;
    if (!elemento) return undefined;

    const info = desenhar({
      elemento,
      pattern,
      staff,
      larguraContainer,
      layout,
    });
    setRenderInfo(info);

    return () => {
      elemento.innerHTML = "";
    };
  }, [fontReady, pattern, staff, larguraContainer, layout]);

  // Atualiza apenas a cor das notas destacadas no SVG já desenhado (O(1)),
  // sem reconstruir o VexFlow 40x por segundo durante a execução.
  // Recolor nota inteira (notehead + haste + acidente); acorde na mesma
  // posição acende inteiro; nota sem altura (midis: []) não.
  useEffect(() => {
    const destaques = new Set(highlight);
    for (const item of renderInfo.noteElements) {
      const el = item.staveNote?.getSVGElement?.();
      if (!el) continue;
      applyNoteHighlight(
        el,
        isNoteHighlighted(item, destaques, highlightStep),
        HIGHLIGHT_COLOR,
        STROKE_COLOR,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderInfo, highlightKey, highlightStep]);

  // Enquanto a fonte Bravura carrega, o container fica vazio — um estado
  // de carregamento explícito evita a leitura de "partitura sumida".
  const carregando = !fontReady ? (
    <p
      role="status"
      className="absolute inset-0 z-10 grid place-items-center text-sm text-slate-500"
    >
      Carregando partitura…
    </p>
  ) : null;

  // No modo "page", não há rolagem horizontal por transform.
  if (layout === "page") {
    return (
      <div
        ref={observadaRef}
        className="relative w-full overflow-x-auto rounded-lg border"
        style={{ background: PAPER_BG, borderColor: "#e5e2d8" }}
      >
        <div
          ref={internaRef}
          style={{
            width: renderInfo.width,
            minHeight: renderInfo.height,
          }}
        />
        {carregando}
      </div>
    );
  }

  // No modo "strip", calcula o deslocamento horizontal exato pelo `currentStep`
  // (se disponível no mapa) ou por `progress` como fallback.
  const larguraTotal = renderInfo.width;
  const larguraUtil =
    larguraContainer === null
      ? larguraTotal
      : Math.min(larguraContainer, larguraTotal);
  const maxOffset = Math.max(0, larguraTotal - larguraUtil);

  // Linha laranja em tempo real: `currentStep` (real-time; `stepAtTime`)
  // → px **sem arredondar** e sem transição CSS; interpolação linear contínua
  // entre passos inteiros de `stepX`. `null` (vazio/não-finito) cai no
  // fallback linear por `progress`.
  let clamped = 0;
  const cursorX =
    currentStep !== null
      ? cursorXForStep(renderInfo.stepX, currentStep, totalSteps(pattern))
      : null;

  if (cursorX !== null) {
    // Mantém a nota atual por volta de 28% da largura visível.
    const alvoScroll = cursorX - larguraUtil * 0.28;
    clamped = Math.min(Math.max(0, alvoScroll), maxOffset);
  } else {
    clamped = Math.min(Math.max(0, Number(progress) || 0), 1) * maxOffset;
  }

  return (
    <div
      ref={observadaRef}
      className={`relative w-full rounded-lg border ${
        fluid ? "overflow-x-auto" : "overflow-hidden"
      }`}
      style={{ background: PAPER_BG, borderColor: "#e5e2d8" }}
    >
      <div
        ref={internaRef}
        className="relative will-change-transform"
        style={{
          width: larguraTotal,
          transform: `translateX(-${clamped}px)`,
          transition: "none",
          minHeight: renderInfo.height,
        }}
      />
      {carregando}
      {cursorX !== null && !fluid && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 bottom-2 w-0.5 bg-amber-500/70"
          style={{
            left: Math.max(0, cursorX - clamped),
            transition: "none",
          }}
        />
      )}
    </div>
  );
}

/**
 * Desenha o grand staff compasso a compasso no container do DOM.
 */
function desenhar({
  elemento,
  pattern,
  staff,
  larguraContainer,
  layout,
}) {
  elemento.innerHTML = "";

  const stepsPerBeat = Number(pattern?.stepsPerBeat) || 4;
  const timeSignature = staff?.timeSignature || "4/4";
  const bpmPorCompasso = beatsPerBar(timeSignature);
  const stepsPorCompasso = Math.max(1, Math.round(bpmPorCompasso * stepsPerBeat));
  const totalCompassos = Math.max(Number(pattern?.bars) || 1, 1);

  const esquerda = staff?.staves?.[0]; // hand: "left"
  const direita = staff?.staves?.[1]; // hand: "right"

  const segsEsq = segmentarNotasPorCompasso(
    esquerda?.notes,
    stepsPorCompasso,
    totalCompassos,
  );
  const segsDir = segmentarNotasPorCompasso(
    direita?.notes,
    stepsPorCompasso,
    totalCompassos,
  );

  const chave = chaveParaVexflow(staff?.key);
  const stepX = new Map();
  const noteElements = [];

  // Calcula larguras ideais por compasso.
  const largurasBase = [];
  for (let c = 0; c < totalCompassos; c += 1) {
    largurasBase.push(
      calcularLarguraCompasso(segsDir[c], segsEsq[c], c === 0),
    );
  }

  // Organiza compassos em sistemas (1 linha no modo "strip", múltiplas linhas no modo "page").
  const larguraMaxLinha =
    layout === "page"
      ? Math.max(360, (larguraContainer || 820) - MARGEM_ESQUERDA - 12)
      : Infinity;

  const sistemas = [];
  if (layout === "page") {
    let atual = [];
    let soma = 0;
    for (let c = 0; c < totalCompassos; c += 1) {
      const w = calcularLarguraCompasso(
        segsDir[c],
        segsEsq[c],
        atual.length === 0,
        155,
      );
      if (atual.length > 0 && soma + w > larguraMaxLinha) {
        sistemas.push(atual);
        atual = [{ index: c, width: calcularLarguraCompasso(segsDir[c], segsEsq[c], true, 155) }];
        soma = atual[0].width;
      } else {
        atual.push({ index: c, width: w });
        soma += w;
      }
    }
    if (atual.length > 0) sistemas.push(atual);

    // Justifica cada sistema (exceto o último se tiver poucos compassos) para preencher a linha.
    for (let s = 0; s < sistemas.length; s += 1) {
      const sis = sistemas[s];
      const somaSis = sis.reduce((acc, item) => acc + item.width, 0);
      const ehUltimoIncompleto = s === sistemas.length - 1 && somaSis < larguraMaxLinha * 0.72;
      if (!ehUltimoIncompleto && somaSis > 0) {
        const fator = larguraMaxLinha / somaSis;
        for (const item of sis) {
          item.width = Math.floor(item.width * fator);
        }
      }
    }
  } else {
    let sis = largurasBase.map((w, index) => ({ index, width: w }));
    const somaStrip = sis.reduce((acc, item) => acc + item.width, 0);
    if (totalCompassos <= 8 && larguraContainer && larguraContainer - MARGEM_ESQUERDA > somaStrip) {
      const fator = (larguraContainer - MARGEM_ESQUERDA - 8) / somaStrip;
      sis = sis.map((item) => ({ ...item, width: Math.floor(item.width * fator) }));
    }
    sistemas.push(sis);
  }

  const larguraTotal =
    layout === "page"
      ? Math.max(larguraContainer || 400, 380)
      : Math.max(
          MARGEM_ESQUERDA + sistemas[0].reduce((acc, item) => acc + item.width, 0) + 12,
          400,
        );

  const alturaTotal =
    sistemas.length * ALTURA_SISTEMA +
    Math.max(0, sistemas.length - 1) * ESPACO_SISTEMAS;

  const renderer = new Renderer(elemento, Renderer.Backends.SVG);
  renderer.resize(larguraTotal, alturaTotal);
  const ctx = renderer.getContext();
  ctx.setFillStyle(STROKE_COLOR);
  ctx.setStrokeStyle(STROKE_COLOR);

  const entradasLigadura = []; // { hand, globalStep, tie, staveNote }
  let swingAdicionado = false;

  /** Constrói as vozes (1 ou 2 trilhas) de uma mão dentro de um compasso. */
  function construirVozesDoCompasso(compSeg, clef, hand) {
    const lanes = compSeg?.lanes?.length ? compSeg.lanes : [[]];
    const vozes = [];
    const notasParaBeam = [];
    const tickablesRegistrados = [];

    lanes.forEach((grupos, laneIndex) => {
      const voz = new Voice(meterParaVoz(1, bpmPorCompasso)).setStrict(false);
      const tickables = [];
      const beamGrupo = [];
      let passoAtual = 0;

      function empurrarPausa(durPassos) {
        const chavePausa = clef === "bass" ? "d/3" : "b/4";
        for (const parte of decomporPassos(durPassos, stepsPerBeat)) {
          let pausa;
          if (laneIndex > 0) {
            // Na voz secundária, usa GhostNote para não poluir com pausas extras.
            pausa = new GhostNote({ duration: parte.duration });
          } else {
            pausa = new StaveNote({
              keys: [chavePausa],
              duration: `${parte.duration}r`,
              clef,
            });
            pausa.setStyle({ fillStyle: "#94a3b8", strokeStyle: "#94a3b8" });
            for (let i = 0; i < parte.dots; i += 1) {
              pausa.addModifier(new Dot(), 0);
            }
          }
          pausa.ticks = new Fraction(parte.ticks, 1);
          tickables.push(pausa);
        }
      }

      for (const grupo of grupos) {
        if (grupo.step > passoAtual) {
          empurrarPausa(grupo.step - passoAtual);
          passoAtual = grupo.step;
        }

        const partesNota = decomporDuracaoNota(grupo.dur, stepsPerBeat);
        let passoParte = grupo.globalStep;

        partesNota.forEach((parte, idxParte) => {
          const ehLeituraRitmica = grupo.midis.length === 0;
          const chaves = ehLeituraRitmica
            ? [clef === "bass" ? "d/3" : "b/4"]
            : [...grupo.midis]
                .sort((a, b) => a - b)
                .map((midi) => midiParaChave(midi, staff?.key));

          const notaStave = new StaveNote({
            keys: chaves,
            duration: parte.duration,
            clef,
            autoStem: lanes.length === 1,
            stemDirection: lanes.length > 1 ? (laneIndex === 0 ? 1 : -1) : undefined,
          });

          for (let i = 0; i < parte.dots; i += 1) {
            notaStave.addModifier(new Dot(), 0);
          }
          notaStave.ticks = new Fraction(parte.ticks, 1);

          // Cifras de acorde (apenas na voz principal da mão direita).
          if (hand === "right" && laneIndex === 0 && idxParte === 0) {
            const cifra = (staff?.chords || []).find(
              (c) => c.step === grupo.globalStep,
            );
            if (cifra) {
              const simbolo = new ChordSymbol().addText(cifra.symbol);
              simbolo.setVertical(ChordSymbolVerticalJustify.TOP);
              notaStave.addModifier(simbolo, 0);
            }

            if (!swingAdicionado && patternSwings(pattern)) {
              const swing = new Annotation("Swing");
              swing.setVerticalJustification(Annotation.VerticalJustify.TOP);
              swing.setJustification(Annotation.HorizontalJustify.LEFT);
              notaStave.addModifier(swing, 0);
              swingAdicionado = true;
            }
          }

          if (idxParte === 0) {
            const tiePrincipal = grupo.ties.find(Boolean) ?? null;
            if (tiePrincipal) {
              entradasLigadura.push({
                hand,
                globalStep: grupo.globalStep,
                tie: tiePrincipal,
                staveNote: notaStave,
              });
            }
          }

          tickables.push(notaStave);
          tickablesRegistrados.push({
            globalStep: passoParte,
            staveNote: notaStave,
          });
          if (!ehLeituraRitmica) {
            noteElements.push({
              staveNote: notaStave,
              midis: grupo.midis,
              globalStep: grupo.globalStep,
            });
          }

          if (parte.duration === "8" || parte.duration === "16") {
            beamGrupo.push(notaStave);
          }

          passoParte += parte.steps;
        });

        passoAtual = grupo.step + grupo.dur;
      }

      if (passoAtual < stepsPorCompasso) {
        empurrarPausa(stepsPorCompasso - passoAtual);
      }

      voz.addTickables(tickables);
      vozes.push(voz);

      if (beamGrupo.length >= 2) {
        notasParaBeam.push(...Beam.generateBeams(beamGrupo));
      }
    });

    return { vozes, notasParaBeam, tickablesRegistrados };
  }

  // Renderiza sistema a sistema e compasso a compasso.
  let xInicioNotas = null;
  let xFimNotas = null;

  sistemas.forEach((sis, sisIndex) => {
    const yBase = sisIndex * (ALTURA_SISTEMA + ESPACO_SISTEMAS) + 18;
    let xCursor = MARGEM_ESQUERDA;

    sis.forEach((item, posNoSistema) => {
      const c = item.index;
      const w = item.width;
      const ehInicioSistema = posNoSistema === 0;
      const ehPrimeiroCompasso = c === 0;
      const ehUltimoCompasso = c === totalCompassos - 1;

      const superior = new Stave(xCursor, yBase, w);
      const inferior = new Stave(xCursor, yBase + DISTANCIA_CLAVES, w);
      superior.setContext(ctx);
      inferior.setContext(ctx);

      if (ehInicioSistema) {
        superior.addClef("treble");
        inferior.addClef("bass");
        if (chave) {
          superior.addKeySignature(chave);
          inferior.addKeySignature(chave);
        }
      }
      if (ehPrimeiroCompasso) {
        superior.addTimeSignature(timeSignature);
        inferior.addTimeSignature(timeSignature);
      }

      if (ehUltimoCompasso) {
        superior.setEndBarType(Barline.type.END);
        inferior.setEndBarType(Barline.type.END);
      }

      superior.draw();
      inferior.draw();

      if (ehPrimeiroCompasso) xInicioNotas = superior.getNoteStartX();
      xFimNotas = superior.getNoteEndX();

      if (ehInicioSistema) {
        new StaveConnector(superior, inferior)
          .setType(StaveConnector.type.BRACE)
          .setContext(ctx)
          .draw();
        new StaveConnector(superior, inferior)
          .setType(StaveConnector.type.SINGLE_LEFT)
          .setContext(ctx)
          .draw();
      }
      if (ehUltimoCompasso) {
        new StaveConnector(superior, inferior)
          .setType(StaveConnector.type.SINGLE_RIGHT)
          .setContext(ctx)
          .draw();
      }

      const dir = construirVozesDoCompasso(segsDir[c], "treble", "right");
      const esq = construirVozesDoCompasso(segsEsq[c], "bass", "left");
      const todasVozes = [...dir.vozes, ...esq.vozes];

      Accidental.applyAccidentals(dir.vozes, chave || "C");
      Accidental.applyAccidentals(esq.vozes, chave || "C");

      const formatter = new Formatter();
      formatter.joinVoices(todasVozes);
      const larguraUtilCompasso = Math.max(
        40,
        superior.getNoteEndX() - superior.getNoteStartX() - 8,
      );
      formatter.format(todasVozes, larguraUtilCompasso, { context: ctx });

      dir.vozes.forEach((v) => v.setContext(ctx).setStave(superior).draw());
      esq.vozes.forEach((v) => v.setContext(ctx).setStave(inferior).draw());

      for (const beam of [...dir.notasParaBeam, ...esq.notasParaBeam]) {
        beam.setContext(ctx).draw();
      }

      for (const reg of [...dir.tickablesRegistrados, ...esq.tickablesRegistrados]) {
        const absX = reg.staveNote.getAbsoluteX();
        if (Number.isFinite(absX) && !stepX.has(reg.globalStep)) {
          stepX.set(reg.globalStep, absX);
        }
      }

      xCursor += w;
    });
  });

  // Bordas da pauta no mapa passo→X: sem isso, a linha laranja congela no
  // último ataque (pausas e a duração da última nota não geram chave) e não
  // chega ao fim do trecho. Ver `completarStepX`.
  completarStepX(stepX, {
    inicioX: xInicioNotas,
    fimX: xFimNotas,
    totalSteps: totalSteps(pattern),
  });

  // Ligaduras entre notas marcadas com "start" e "stop".
  for (const hand of ["left", "right"]) {
    const starts = entradasLigadura.filter((e) => e.hand === hand && e.tie === "start");
    const stops = entradasLigadura.filter((e) => e.hand === hand && e.tie === "stop");
    for (let i = 0; i < Math.min(starts.length, stops.length); i += 1) {
      try {
        new StaveTie({
          firstNote: starts[i].staveNote,
          lastNote: stops[i].staveNote,
          firstIndexes: [0],
          lastIndexes: [0],
        })
          .setContext(ctx)
          .draw();
      } catch {
        // Ignora ligadura entre sistemas diferentes se a nota não suportar tie direto.
      }
    }
  }

  return { width: larguraTotal, height: alturaTotal, stepX, noteElements };
}
