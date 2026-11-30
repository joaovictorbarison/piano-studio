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
 * @param {number|null} [props.highlightStep] Passo do checkpoint pendente —
 *   quando definido, só notas nesse passo são acesas.
 * @param {boolean} [props.fluid] Quando `true`, o container permite rolagem
 *   horizontal do papel em vez de recortá-lo — usado pela partitura inline
 *   nos cards, onde o papel (barras × 170 px) não cabe na largura útil do
 *   telefone. O padrão (`false`) é o comportamento histórico: recortar.
 */

import { useEffect, useRef, useState } from "react";

import {
  Annotation,
  Barline,
  ChordSymbol,
  ChordSymbolVerticalJustify,
  Dot,
  Fraction,
  Font,
  Formatter,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  StaveTie,
  Voice,
} from "vexflow/core";

import {
  beatsPerBar,
  patternSwings,
  stepsPerBar,
} from "../lib/pattern.js";
import {
  decomporPassos,
  durParaVexflow,
  midiParaChave,
  TICKS_POR_TEMPO,
} from "../lib/scoreViewConversion.js";

/** Cor da nota que está soando — âmbar do app (amber-500). */
const HIGHLIGHT_COLOR = "#f59e0b";

/** O "papel" do pentagrama (e o que o envolve) — emula partitura impressa. */
const PAPER_BG = "#FDFCF8";

/** Tinta da pauta e das notas (escura sobre papel claro). */
const STROKE_COLOR = "#1f2937";

/** Fonte Bravura servida localmente (offline-first, nunca CDN). */
const BRAVURA_URL = "/fonts/bravura.woff2";

/** Largura reservada para cada compasso no pentagrama rolável. */
const LARGURA_POR_COMPASSO = 175;

/** Altura do desenho (dois pentagramas + margens). */
const ALTURA = 220;

/** Converte a tonalidade do staff na especificação de armadura do VexFlow. */
function chaveParaVexflow(key) {
  if (!key || !key.tonic) return null;
  const tonic = String(key.tonic);
  return key.mode === "minor" ? `${tonic}m` : tonic;
}

export function ScoreView({
  pattern,
  staff,
  highlight = [],
  highlightStep = null,
  progress = 0,
  fluid = false,
}) {
  const observadaRef = useRef(null);
  const internaRef = useRef(null);
  const [larguraContainer, setLarguraContainer] = useState(null);
  const [fontReady, setFontReady] = useState(false);

  const totalCompassosView = Math.max(Number(pattern?.bars) || 1, 1);
  const larguraPadrao = Math.max(totalCompassosView * LARGURA_POR_COMPASSO, 400);
  // Peças curtas enchem o papel que o aluno está vendo; as longas mantêm a
  // proporção por compasso (o aluno rola para ver o resto).
  const largura =
    totalCompassosView <= 8 && larguraContainer && larguraContainer > larguraPadrao
      ? Math.floor(larguraContainer)
      : larguraPadrao;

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

  // Mede a largura útil do container para o scroll: o VexFlow escreve num
  // canvas maior que a janela, e o deslocamento por `scrollPx` revela o
  // conteúdo. Um `ResizeObserver` acompanha mudanças de tamanho (ex.: barra
  // lateral aparecendo/recolhendo).
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;

    const elemento = observadaRef.current;
    if (!elemento) return undefined;

    const observa = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect?.width;
        if (w && w > 0) setLarguraContainer(w);
      }
    });

    observa.observe(elemento);

    return () => observa.disconnect();
  }, []);

  // Desenha depois da fonte pronta. O VexFlow escreve direto no DOM, então o
  // container é limpo antes de cada desenho para não acumular SVGs com o
  // StrictMode do React 19 (armadilha do React, não do VexFlow).
  useEffect(() => {
    if (!fontReady) return undefined;

    const elemento = internaRef.current;
    if (!elemento) return undefined;

    desenhar(elemento, pattern, staff, highlight, highlightStep, largura);

    return () => {
      elemento.innerHTML = "";
    };
  }, [fontReady, pattern, staff, highlight, highlightStep, largura]);

  const larguraUtil =
    larguraContainer === null
      ? largura
      : Math.min(larguraContainer, largura);

  const maxOffset = Math.max(0, largura - larguraUtil);
  const clamped = Math.round(
    Math.min(Math.max(0, Number(progress) || 0), 1) * maxOffset,
  );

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
        className="will-change-transform"
        style={{
          width: largura,
          transform: `translateX(-${clamped}px)`,
          transition: "transform 0.18s linear",
          minHeight: ALTURA,
        }}
      />
    </div>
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
function desenhar(elemento, pattern, staff, highlight, highlightStep, largura) {
  elemento.innerHTML = "";

  const stepsPerBeat = Number(pattern?.stepsPerBeat) || 4;
  const timeSignature = staff?.timeSignature || "4/4";
  const bpmPorCompasso = beatsPerBar(timeSignature);
  const stepsPorCompasso = bpmPorCompasso * stepsPerBeat;
  const totalCompassos = Math.max(Number(pattern?.bars) || 1, 1);
  const larguraFinal = Math.max(
    Math.floor(Number(largura) || 0),
    Math.max(totalCompassos * LARGURA_POR_COMPASSO, 400),
  );

  const renderer = new Renderer(elemento, Renderer.Backends.SVG);
  renderer.resize(larguraFinal, ALTURA);
  const ctx = renderer.getContext();
  ctx.setFillStyle(STROKE_COLOR);
  ctx.setStrokeStyle(STROKE_COLOR);

  const destaques = new Set(highlight);
  const entradas = []; // { hand, step, midi, tie, staveNote }
  // Todos os tickables (notas e pausas), para posicionar as barras no
  // intervalo vazio entre o fim de um compasso e o início do próximo.
  const todosTickables = []; // { step, dur, staveNote }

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
    const passos = stepsPerBar(pattern) * totalCompassos;

    /** Cria uma pausa gravável que cobre `durPassos` passos. */
    function criarPausas(durPassos) {
      // A pausa precisa nascer na clave certa: com a chave errada, o VexFlow
      // põe o glifo da pausa de semínima entre os dois pentagramas, onde o
      // aluno confunde com bandeira/ornamento do acorde logo acima.
      const chave = clef === "bass" ? "d/3" : "b/4";
      let base = passoAtual;
      for (const parte of decomporPassos(durPassos, stepsPerBeat)) {
        const pausa = new StaveNote({
          keys: [chave],
          duration: `${parte.duration}r`,
          clef,
        });
        // A pausa em cinza: ela ensina o silêncio, mas não deve competir
        // com as notas no olho do aluno.
        pausa.setStyle({ fillStyle: "#94a3b8", strokeStyle: "#94a3b8" });
        for (let i = 0; i < parte.dots; i++) {
          pausa.addModifier(new Dot(), 0);
        }
        pausa.ticks = new Fraction(parte.ticks, 1);
        const passosPausa = Math.round(
          (parte.ticks * stepsPerBeat) / TICKS_POR_TEMPO,
        );
        tickables.push(pausa);
        todosTickables.push({ step: base, dur: passosPausa, staveNote: pausa });
        base += passosPausa;
      }
    }

    // O `step` do modelo manda: notas caem na sua posição e os vazios
    // viram pausas — sem elas, o Formatter enfileira tudo e o X deixa
    // de mapear para o tempo. Acordes (mesmo `step` e `dur`) viram UM
    // StaveNote com várias alturas — é assim que o VexFlow Empilha as
    // cabeças no mesmo X; sem isso cada nota do acorde abre um slot.
    const grupos = [];
    for (const nota of entradaStaff?.notes || []) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.step === nota.step && ultimo.dur === nota.dur) {
        if (
          nota.midi !== null &&
          !ultimo.midis.includes(nota.midi)
        ) {
          ultimo.midis.push(nota.midi);
        }
        ultimo.fontes.push(nota);
        continue;
      }

      grupos.push({
        step: nota.step,
        dur: nota.dur,
        midis: nota.midi === null ? [] : [nota.midi],
        fontes: [nota],
      });
    }

    let passoAtual = 0;

    for (const grupo of grupos) {
      if (grupo.step > passoAtual) {
        criarPausas(grupo.step - passoAtual);
        passoAtual = grupo.step;
      }

      const { duration, ticks, dots } = durParaVexflow(grupo.dur, stepsPerBeat);
      const chaves = [...grupo.midis]
        .sort((a, b) => a - b)
        .map((midi) => midiParaChave(midi, staff?.key));
      const notaStave = new StaveNote({ keys: chaves, duration, clef, autoStem: true });

      // VexFlow 5 não aceita strings pontuadas ("qd", "hd") na duração: o
      // ponto é um modificador `Dot` e os ticks são corrigidos para que o
      // `Formatter` posicione a nota com o comprimento real (duração
      // preservada, `absX` linear em relação ao passo).
      for (let i = 0; i < dots; i++) {
        notaStave.addModifier(new Dot(), 0);
      }
      notaStave.ticks = new Fraction(ticks, 1);

      // Acende as notas que estão soando — o estilo deve ser aplicado ANTES do desenho.
      const acende = grupo.midis.some(
        (midi) =>
          destaques.has(midi) &&
          (highlightStep === null || grupo.step === highlightStep),
      );
      if (acende) {
        notaStave.setStyle({
          fillStyle: HIGHLIGHT_COLOR,
          strokeStyle: HIGHLIGHT_COLOR,
        });
        for (let i = 0; i < chaves.length; i++) {
          notaStave.setKeyStyle(i, {
            fillStyle: HIGHLIGHT_COLOR,
            strokeStyle: HIGHLIGHT_COLOR,
          });
        }
        notaStave.setStemStyle({
          fillStyle: HIGHLIGHT_COLOR,
          strokeStyle: HIGHLIGHT_COLOR,
        });
      }

      for (const fonte of grupo.fontes) {
        entradas.push({
          hand: entradaStaff.hand,
          step: fonte.step,
          midi: fonte.midi,
          tie: fonte.tie,
          staveNote: notaStave,
        });
      }
      tickables.push(notaStave);
      todosTickables.push({ step: grupo.step, dur: grupo.dur, staveNote: notaStave });
      passoAtual = grupo.step + grupo.dur;
    }

    // Pausa final até o fim do padrão: sem ela a voz não fecha o compasso.
    if (passoAtual < passos) criarPausas(passos - passoAtual);

    voz.addTickables(tickables);
    return voz;
  }

  const esquerda = staff?.staves?.[0]; // hand: "left"
  const direita = staff?.staves?.[1]; // hand: "right"

  const vozEsquerda = construirVoz(esquerda, "bass");
  const vozDireita = construirVoz(direita, "treble");

  // --- Modificadores nas notas ANTES de formatar e desenhar ---
  // Cifres de acorde acima do pentagrama de cima (mão direita).
  for (const cifra of staff?.chords || []) {
    const entrada =
      entradas.find((e) => e.hand === "right" && e.step === cifra.step) ||
      entradas.find((e) => e.hand === "right" && e.step >= cifra.step) ||
      entradas.find((e) => e.step === cifra.step) ||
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

  // Barra de finalização dupla (fina+grossa) ao fim das partituras —
  // sem ela o exemplo "acaba do nada".
  superior.setEndBarType(Barline.type.END);
  inferior.setEndBarType(Barline.type.END);

  superior.draw();
  inferior.draw();

  // Chave de agrupamento (brace) une os dois pentagramas.
  new StaveConnector(superior, inferior)
    .setType(StaveConnector.type.BRACE)
    .setContext(ctx)
    .draw();


  // Um só Formatter para as duas vozes: alinha as mãos na horizontal.
  // O `formatToStave` justifica o conteúdo dentro do espaço útil do
  // pentagrama (do fim do preâmbulo até a barra final) — nunca além.
  const formatter = new Formatter();
  formatter.joinVoices([vozDireita, vozEsquerda]);
  formatter.formatToStave([vozDireita, vozEsquerda], superior, {
    context: ctx,
  });

  // Desenha cada voz no seu pentagrama (armadilha 3: sem Formatter.draw()).
  vozDireita.setContext(ctx).setStave(superior).draw();
  vozEsquerda.setContext(ctx).setStave(inferior).draw();

  // Barras de compasso dentro da página (depois de formatar, para saber o
  // x). A barra vai no PONTO MÉDIO do intervalo entre o fim do último
  // tickable do compasso anterior e o início do primeiro deste — um vão
  // sempre vazio, ao contrário da aproximação por margem fixa que
  // sobrepunha a barra às cabeças.
  for (let compasso = 1; compasso < totalCompassos; compasso += 1) {
    const limite = compasso * stepsPorCompasso;
    const antes = todosTickables.filter((t) => t.step < limite);
    const depois = todosTickables.filter((t) => t.step >= limite);

    if (!antes.length || !depois.length) continue;

    const fim = Math.max(
      ...antes.map(
        (t) => t.staveNote.getAbsoluteX() + t.staveNote.getWidth(),
      ),
    );
    const ini = Math.min(
      ...depois.map((t) => t.staveNote.getAbsoluteX()),
    );
    const xBarra = (fim + ini) / 2;

    new Barline(Barline.type.SINGLE).drawVerticalBar(superior, xBarra, false);
    new Barline(Barline.type.SINGLE).drawVerticalBar(inferior, xBarra, false);
  }

  // Ligaduras: emparelha "start" com "stop" dentro de cada mão.
  for (const hand of ["left", "right"]) {
    const starts = entradas.filter((e) => e.hand === hand && e.tie === "start");
    const stops = entradas.filter((e) => e.hand === hand && e.tie === "stop");
    const startsDaPagina = starts;
    const stopsDaPagina = stops;
    for (let i = 0; i < Math.min(startsDaPagina.length, stopsDaPagina.length); i++) {
      const ligadura = new StaveTie({
        firstNote: startsDaPagina[i].staveNote,
        lastNote: stopsDaPagina[i].staveNote,
        firstIndexes: [0],
        lastIndexes: [0],
      });
      ligadura.setContext(ctx).draw();
    }
  }
}
