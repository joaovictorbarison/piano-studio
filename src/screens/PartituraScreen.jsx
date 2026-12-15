/**
 * Tela de partitura tocável (motor de partitura — Lote 1).
 *
 * É a tela onde o aluno de fato toca o padrão. O transporte roda a grade do
 * padrão, o teclado virtual é o instrumento e as três vistas — pentagrama,
 * notas caindo e grade — mostram a mesma leitura dos passos.
 *
 * Em modo "espera" o transporte para em cada checkpoint e só avança quando o
 * aluno toca a(s) altura(s) certa(s); em modo "play" ele toca do começo ao
 * fim sem parar.
 *
 * A tela é dona do timer do transporte: o transporte é criado em um
 * `useEffect`, `tick()` é disparado a cada 25 ms por um `setInterval` e o
 * timer é limpo (com `dispose()`) no `cleanup`. Assim o transporte continua
 * sem relógio próprio e fácil de testar.
 *
 * @param {Object} props
 * @param {Object} props.pattern O padrão pronto. O App faz o lookup e passa o objeto.
 * @param {() => void} props.onBack Sai da tela (volta para a biblioteca).
 * @param {{ patternId: string, seconds: number }} props.onFinish Avisa o tempo praticado ao sair.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Keyboard, Maximize2, Minimize2, Mic, Minus, Pause, Play, Plus, Square } from "lucide-react";

import { buildKeysForWhiteCount, maxStartMidi, MAX_WHITE_KEYS, MIN_VISIBLE_WHITE_KEYS, teclasVisiveis } from "../lib/keyboardGeometry.js";
import { MAX_BPM, MIN_BPM, clampBpm } from "../lib/metronome.js";
import { connectMidi, supportsWebMidi } from "../lib/midiInput.js";
import {
  connectMicrophone,
  supportsMicrophoneInput,
  muteMicrophoneDetection,
  listarMicrofones,
} from "../lib/microphoneInput.js";
import { createPatternTransport } from "../lib/patternPlayer.js";
import {
  patternCheckpoints,
  patternNotes,
  stepAtTimeFractional,
  totalSteps,
} from "../lib/pattern.js";
import {
  patternToEvents,
  patternToFalling,
  patternToGrid,
  patternToStaff,
} from "../lib/patternViews.js";
import { soundingNow } from "../lib/soundingNow.js";
import { clampPianoVolume, getPianoVolume, setPianoVolume } from "../lib/pianoOutput.js";
import { FallingNotes } from "../components/FallingNotes.jsx";
import { PatternGrid } from "../components/PatternGrid.jsx";
import { PianoKeyboard } from "../components/PianoKeyboard.jsx";
import { ScoreView } from "../components/ScoreView.jsx";
import { ScoreViewer } from "../components/ScoreViewer.jsx";
import { ReferenceVideos } from "../components/ReferenceVideos.jsx";
import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { videoRefsForPattern } from "../data/videoRefs.js";

/** O timer do transporte: um `tick` a cada 25 ms (40 vezes por segundo). */
const TICK_MS = 25;

/** Teclas brancas, por classe de altura (semitom dentro da oitava). */
const WHITE_PITCHES = [0, 2, 4, 5, 7, 9, 11];

/** As 52 teclas brancas do piano (A0–C8), na ordem — referência da âncora. */
const PIANO_BRANCAS = buildKeysForWhiteCount(21, MAX_WHITE_KEYS).whiteKeys;

/** Rótulo de cada nível do padrão, em português. */
const LEVEL_LABELS = {
  iniciante: "Iniciante",
  basico: "Básico",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

/** As janelas de leitura (segundos à frente) que o botão –/+ percorre. */
const WINDOW_CHOICES = [2, 4, 6];

/** Texto de cada status do transporte, em português. */
const STATUS_LABELS = {
  idle: "Pronto para começar",
  running: "Tocando",
  paused: "Esperando a sua nota",
  finished: "Concluído",
};

/**
 * Texto do status do transporte, em português.
 *
 * "Pausado" no modo Ouvir não é espera de nota: só o modo Esperar para o
 * transporte à espera do aluno. Sem isso, o modo Ouvir pausado exibiria
 * "Esperando a sua nota", que é texto de outro modo.
 *
 * @param {string|null|undefined} status
 * @param {"play"|"wait"} mode
 * @returns {string}
 */
export function rotuloDoStatus(status, mode) {
  if (status === "paused" && mode === "play") return "Pausado";
  return STATUS_LABELS[status] ?? "";
}

/**
 * Alturas que o teclado deve acender como "soando" agora.
 *
 * No modo Esperar o transporte para **em cima** do checkpoint: o instante
 * cai dentro da duração da nota do checkpoint, mas o app não a tocou (quem
 * toca é o aluno — Opção Y). Sem este filtro, a tecla do checkpoint
 * apareceria preenchida como se estivesse soando, escondendo o anel de
 * "pendente". Fora da pausa do modo Esperar, a lista é a do `soundingNow`.
 *
 * @param {Array<{ midi: number, timeSec: number, durSec: number }>} eventos
 * @param {number} elapsedMs
 * @param {{ mode?: "play"|"wait", status?: string, pending?: number[] }} [contexto]
 * @returns {number[]}
 */
export function alturasSoando(eventos, elapsedMs, contexto = {}) {
  const alturas = soundingNow(eventos, Number(elapsedMs) / 1000);

  if (contexto.mode === "wait" && contexto.status === "paused") {
    const pendentes = new Set(
      Array.isArray(contexto.pending) ? contexto.pending : [],
    );

    return alturas.filter((midi) => !pendentes.has(midi));
  }

  return alturas;
}

/**
 * O alcance inicial do teclado virtual: ancora na faixa da peça, usando a
 * janela mínima (14 brancas) como orçamento.
 *
 * Quando a peça cabe na janela mínima, sobra até uma oitava de margem
 * abaixo — contexto para o aluno enxergar o acompanhamento. Quando ela é
 * mais larga, a margem é zero e a janela começa na nota mais grave: a
 * primeira nota e o primeiro checkpoint nunca ficam fora do teclado. O teto
 * final mantém a faixa inteira dentro do piano, inclusive perto de C8.
 *
 * @param {Object} pattern
 * @returns {{ startMidi: number, octaves: number }}
 */
function tecladoDoPattern(pattern) {
  const alturas = patternNotes(pattern)
    .map((nota) => nota.midi[0])
    .filter((midi) => typeof midi === "number" && Number.isFinite(midi));

  if (alturas.length === 0) return { startMidi: 48, octaves: 2 };

  const grave = Math.min(...alturas);
  const aguda = Math.max(...alturas);

  // A última branca no ou abaixo da nota mais grave e a primeira no ou
  // acima da mais aguda delimitam a faixa da peça no piano.
  let iGrave = -1;
  let iAguda = -1;

  for (let i = 0; i < PIANO_BRANCAS.length; i += 1) {
    if (PIANO_BRANCAS[i] <= grave) iGrave = i;
    if (iAguda === -1 && PIANO_BRANCAS[i] >= aguda) iAguda = i;
  }

  if (iGrave === -1 || iAguda === -1) return { startMidi: 48, octaves: 2 };

  const necessarias = iAguda - iGrave + 1;
  // Até uma oitava de contexto abaixo, só com a folga que a janela mínima
  // tiver — peça mais larga que ela começa na própria nota mais grave.
  const margem = Math.min(
    7,
    Math.max(0, MIN_VISIBLE_WHITE_KEYS - necessarias),
  );
  const startMidi = Math.min(
    PIANO_BRANCAS[Math.max(0, iGrave - margem)],
    maxStartMidi(MIN_VISIBLE_WHITE_KEYS),
  );

  const maisAguda = Math.min(108, aguda + 12);
  const octaves = Math.max(1, Math.ceil((maisAguda - startMidi + 1) / 12));

  return { startMidi, octaves: Math.min(4, octaves) };
}

export function PartituraScreen({ pattern, onBack, onFinish }) {
  const { id: patternId, title, description, level, bpm: bpmDoPattern } = pattern;
  // Vídeos sugeridos para o padrão aberto (F5-04) — só existe quando
  // há uma sugestão curada para ele.
  const videoRefs = useMemo(() => videoRefsForPattern(pattern.id), [pattern.id]);
  const [tab, setTab] = useState("pentagrama"); // "pentagrama" | "completa" | "caindo" | "grade"
  const [fullScoreOpen, setFullScoreOpen] = useState(false);
  const [mode, setMode] = useState("wait"); // "play" | "wait"
  const [bpm, setBpm] = useState(() => clampBpm(bpmDoPattern));
  /** Volume do piano (0..1), persistido; slider 0–100%. Só o piano. */
  const [pianoVolume, setPianoVolumeState] = useState(() => getPianoVolume());

  /** O BPM da montagem — o efeito de criação só usa este valor (mudanças
      depois vão pelo `setBpm`, nunca recriando o transporte). */
  const bpmInicialRef = useRef(bpm);

  const transportRef = useRef(null);
  const statusRef = useRef("idle");
  /** Tempo praticado desde o último (re)início, em milissegundos. */
  const segundosRef = useRef(0);
  /** Já entregou `onFinish` nesta montagem? Evita entregar duas vezes. */
  const finishEntregueRef = useRef(false);
  /** Lê os props instáveis por ref, para o efeito de desmontagem não
      depender da identidade da função (que muda a cada re-render do App). */
  const onFinishRef = useRef(onFinish);
  const patternIdRef = useRef(patternId);

  // Mantém os refs atualizados sem criar dependências instáveis no efeito
  // de desmontagem (que precisa de deps estáveis para rodar apenas na
  // saída real da tela, não a cada re-render do App).
  useEffect(() => {
    onFinishRef.current = onFinish;
    patternIdRef.current = patternId;
  }, [onFinish, patternId]);

  const [estado, setEstado] = useState(null);
  /** F6-03 — passo de início do trecho de loop (null = sem loop). */
  const [loopInicio, setLoopInicio] = useState(null);
  /** F6-03 — passo de fim do trecho de loop. */
  const [loopFim, setLoopFim] = useState(null);
  /** Tempo decorrido do transporte, lido continuamente pelo relógio de áudio. */
  const [elapsedMs, setElapsedMs] = useState(0);
  /** Qual mão está ativa (filtro de vozes no padrão inteiro). */
  const [mao, setMao] = useState("ambas"); // "ambas" | "direita" | "esquerda"
  /** Raiz do FallingNotes (alvo das notas caindo, quando a aba está ativa). */
  const caindoRef = useRef(null);
  /** Margem-top aplicada ao piano: o desloca para cima até a linha de ataque. */
  const [margemPiano, setMargemPiano] = useState(0);
  /**
   * Alinha o contêiner de notas caindo com o piano: `left` e `width` do
   * FallingNotes são iguais aos do teclado — assim as colunas das notas
   * (`posicaoBranca`) caem sobre as teclas acessas exatamente.
   */
  const [estiloCaindo, setEstiloCaindo] = useState(null);
  /** Último deslocamento aplicado: para medição idempotente. */
  const estiloCaindoRef = useRef({ width: 0, marginLeft: 0 });

  const patternEfetivo = useMemo(() => {
    if (mao === "ambas") return pattern;

    const maoFiltro = mao === "direita" ? "right" : "left";

    return {
      ...pattern,
      voices: pattern.voices.filter((voz) => voz.hand === maoFiltro),
    };
  }, [pattern, mao]);

  const hasBothHands =
    pattern.voices.some((voz) => voz.hand === "left") &&
    pattern.voices.some((voz) => voz.hand === "right");
  /** Alturas que o aluno está segurando no teclado (visual de tecla pressionada). */
  const [pressed, setPressed] = useState([]);
  /** Alturas detectadas pelo microfone, acesas por instantes (sem som do app). */
  const [micPressed, setMicPressed] = useState([]);
  const micPressedTimerRef = useRef(null);
  const [windowSeconds, setWindowSeconds] = useState(4);

  /**
   * Acende a tecla da nota ouvida pelo microfone por um instante.
   *
   * @param {number} midi
   * @returns {void}
   */
  const destacarNotaDoMicrofone = useCallback((midi) => {
    setMicPressed((atual) => (atual.includes(midi) ? atual : [...atual, midi]));
    clearTimeout(micPressedTimerRef.current);
    micPressedTimerRef.current = setTimeout(() => setMicPressed([]), 300);
  }, []);

  const checkpoints = useMemo(() => patternCheckpoints(patternEfetivo), [patternEfetivo]);
  const staff = useMemo(() => patternToStaff(patternEfetivo), [patternEfetivo]);
  const notasCaindo = useMemo(() => patternToFalling(patternEfetivo, bpm), [patternEfetivo, bpm]);
  const eventos = useMemo(() => patternToEvents(patternEfetivo, bpm), [patternEfetivo, bpm]);
  // Teclado acende sozinho: quem toca (o aluno ou o padrão durante a
  // execução) aparece aceso. Parado/concluído/pré-início não acende nada
  // sozinho — união sem duplicar com o tocado pelo aluno.
  const soandoAtivo =
    estado?.status === "running" || estado?.status === "paused";

  const soando = useMemo(
    () =>
      soandoAtivo
        ? alturasSoando(eventos, elapsedMs, {
            mode,
            status: estado?.status,
            pending: estado?.pending,
          })
        : [],
    [eventos, elapsedMs, soandoAtivo, mode, estado],
  );

  const pressedExibidos = useMemo(
    () => [...new Set([...pressed, ...soando, ...micPressed])],
    [pressed, soando, micPressed],
  );
  const grid = useMemo(() => patternToGrid(patternEfetivo), [patternEfetivo]);
  const tecladoDoPatternMemo = useMemo(() => tecladoDoPattern(pattern), [pattern]);
  const { startMidi: inicioPeca } = tecladoDoPatternMemo;

  // A janela do teclado começa nas alturas da peça e cresce conforme a
  // largura disponível (2 oitavas no mínimo, até o piano inteiro). O aluno
  // pode levar a janela para outra parte do teclado com os botões — a
  // decisão dele prevalece sobre a automática (que é o modo inicial).
  const tecladoContainerRef = useRef(null);
  const [larguraTeclado, setLarguraTeclado] = useState(0);

  useLayoutEffect(() => {
    const node = tecladoContainerRef.current;

    if (!node) return undefined;

    if (typeof ResizeObserver === "undefined") {
      setLarguraTeclado(node.getBoundingClientRect().width);
      return undefined;
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect?.width) setLarguraTeclado(entry.contentRect.width);
      }
    });

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  // Quantas teclas brancas cabem na largura medida. Sem medição (SSR ou
  // primeira renderização) o mínimo de 2 oitavas (14 brancas) vale.
  const { whiteCount } = useMemo(
    () => teclasVisiveis(larguraTeclado),
    [larguraTeclado],
  );

  // O início mais agudo possível: a primeira branca da última faixa que
  // ainda cabe até C8. Impede o teclado de passar do topo do piano.
  const inicioMaximoTeclado = useMemo(
    () => maxStartMidi(whiteCount),
    [whiteCount],
  );

  const [inicioTecladoTarget, setInicioTecladoTarget] = useState(() => inicioPeca);
  const [inicioTeclado, setInicioTeclado] = useState(() => inicioPeca);

  // O clamp é só de exibição: o alvo continua guardando a âncora da peça.
  // Se o alvo fosse mutado para o teto da janela atual, abrir numa janela
  // larga e estreitar depois perderia a âncora para sempre (`maxStartMidi`
  // cai conforme `whiteCount` cresce). O deslize manual do aluno é
  // clampado em `moverTeclado`.
  const startTeclado = useMemo(
    () =>
      alignWhite(
        Math.max(21, Math.min(inicioTeclado, inicioMaximoTeclado)),
      ),
    [inicioTeclado, inicioMaximoTeclado],
  );

  const pending = estado?.pending ?? [];

  function alignWhite(midi) {
    let m = midi;

    while (m > 21 && !WHITE_PITCHES.includes(((m % 12) + 12) % 12)) {
      m -= 1;
    }

    return Math.max(21, m);
  }


  // A exibição do teclado desliza devagar em direção ao target — tangível.
  useEffect(() => {
    let raf = null;

    const tick = () => {
      setInicioTeclado((current) => {
        const target = inicioTecladoTarget;

        if (current === target) return current;

        const diff = target - current;
        const passo = Math.max(1, Math.floor(Math.abs(diff) * 0.18));

        return diff > 0 ? Math.min(target, current + passo) : Math.max(target, current - passo);
      });

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, [inicioTecladoTarget]);

  /** Desloca a janela do teclado 12 semitons para um lado (modo manual). */
  const moverTeclado = useCallback((delta) => {
    setInicioTecladoTarget((start) => {
      const alvo = alignWhite(start + delta * 12);

      return Math.max(21, Math.min(inicioMaximoTeclado, alvo));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- alignWhite é estável
  }, [inicioMaximoTeclado]);

  // O passo do checkpoint pendente: só notas nesse passo (e com altura
  // pendente) são realçadas — não todas as futuras com a mesma altura.
  const pendingStep = useMemo(
    () =>
      estado && estado.checkpointIndex < checkpoints.length
        ? (checkpoints[estado.checkpointIndex]?.step ?? null)
        : null,
    [estado, checkpoints],
  );

  // Progresso contínuo no pentagrama (0..1) — orienta a tira a acompanhar
  // a música, como a letra de um teleprompter.
  const passoAtual = useMemo(
    () => stepAtTimeFractional(patternEfetivo, bpm, elapsedMs / 1000),
    [patternEfetivo, bpm, elapsedMs],
  );
  const progressoPentagrama = useMemo(() => {
    const total = totalSteps(patternEfetivo);

    return total > 0 ? Math.min(Math.max(passoAtual / total, 0), 1) : 0;
  }, [patternEfetivo, passoAtual]);

  /**
   * O aluno tocou uma altura (nota caindo ou bloco da grade).
   * O som é responsabilidade do transporte: `pressMidi` já toca a nota.
   */
  const handlePressMidi = useCallback((midi) => {
    transportRef.current?.pressMidi(midi);
  }, []);

  /**
   * O aluno apertou uma tecla do teclado: toca a nota e marca a tecla.
   */
  const handleKeyboardPress = useCallback((midi) => {
    muteMicrophoneDetection();
    setPressed((atual) => (atual.includes(midi) ? atual : [...atual, midi]));
    transportRef.current?.pressMidi(midi);
  }, []);

  /**
   * O aluno soltou uma tecla do teclado.
   */
  const handleKeyboardRelease = useCallback((midi) => {
    setPressed((atual) => atual.filter((m) => m !== midi));
  }, []);

  const tocando =
    estado?.status === "running" || estado?.status === "paused";

  /**
   * Espelha o FallingNotes no piano: o piano fica sempre encostado na
   * linha de ataque (o rodapé do FallingNotes, logo acima do teclado —
   * como a régua âmbar diz). Quando o transporte toca, as teclas acesas
   * ficam na linha — alinhadas com o pico da nota cainda que soa.
   */
  useLayoutEffect(() => {
    const pianoEl = tecladoContainerRef.current;
    const caindoEl = caindoRef.current;
    if (!pianoEl || !caindoEl) return;

    const alvo = caindoEl.getBoundingClientRect().bottom;
    const atual = pianoEl.getBoundingClientRect().top;
    if (atual === alvo) return;

    // Sem o updater funcional: `margemPiano + delta` torna a escrita
    // idempotente se o efeito rodar duas vezes antes do commit (o updater
    // funcional compensaria o delta de novo quando o estado já foi
    // atualizado e o DOM ainda não).
    setMargemPiano(margemPiano + (alvo - atual));
  }, [tab, margemPiano]);

  /**
   * Espelha o contêiner do piano no contêiner de notas caindo: as colunas
   * das notas usam as mesmas posições (em %) do teclado, mas nas larguras
   * dos contêineres — se ambos têm largura e origem iguais, as notas caem
   * sobre as teclas exatamente.
   */
  useLayoutEffect(() => {
    const pianoContainer = tecladoContainerRef.current;
    // O grupo do teclado (o visível, com as teclas) é referência — o
    // contêiner é inserido pelos botões ‹/› ao redor dele.
    const pianoEl =
      pianoContainer?.querySelector('[aria-label="Teclado virtual"]') ??
      pianoContainer;
    const caindoEl = caindoRef.current;
    if (!pianoEl || !caindoEl) return;

    const pr = pianoEl.getBoundingClientRect();
    // O FallingNotes pode já estar deslocado por uma margem aplicada de
    // outro ciclo — remove-a antes de medir a origem original.
    const crOriginal = caindoEl.getBoundingClientRect();
    const crLeftOriginal =
      crOriginal.left - estiloCaindoRef.current.marginLeft;
    const width = Math.round(pr.width);
    const marginLeft = Math.round(pr.left - crLeftOriginal);
    estiloCaindoRef.current = { width, marginLeft };

    setEstiloCaindo((atual) =>
      atual && atual.width === width && atual.marginLeft === marginLeft
        ? atual
        : { width, marginLeft },
    );
  }, [tab, larguraTeclado]);

  /**
   * O aluno pediu para começar ou para parar.
   *
   * Começar = `start()` (recomeçar do início se já acabou); parar = `stop()`
   * (a tela fica "Parado" e o aluno decide a hora de voltar).
   */
  const handleComecarParar = useCallback(() => {
    const transporte = transportRef.current;
    if (!transporte) return;

    if (tocando) {
      transporte.stop();
      return;
    }

    transporte.start();
  }, [tocando]);

  /** Zoom na leitura: percorre as janelas (2 s, 4 s, 6 s). */
  const zoomWindow = useCallback((delta) => {
    setWindowSeconds((atual) => {
      const indice = WINDOW_CHOICES.indexOf(atual);
      const proximo = Math.min(
        WINDOW_CHOICES.length - 1,
        Math.max(0, (indice === -1 ? 1 : indice) + delta),
      );

      return WINDOW_CHOICES[proximo];
    });
  }, []);

  /**
   * Entrega o tempo praticado ao App exatamente uma vez por montagem.
   * Chame ao sair por qualquer rota (botão Voltar ou desmontagem).
   *
   * Só entrega se o aluno realmente praticou (`segundosRef.current > 0`):
   * abrir a tela e sair sem tocar não grava nada. O guard de `0` também
   * blindou o probe do StrictMode (setup → cleanup → setup na montagem),
   * cuja limpeza rodaria com `segundosRef` ainda zerado.
   *
   * Lê `onFinish`/`patternId` por ref: a identidade da função muda a cada
   * re-render do App, mas o efeito de limpeza tem deps estáveis e só roda
   * no desmontamento real.
   */
  const deliverFinish = useCallback(() => {
    if (finishEntregueRef.current) return;
    if (segundosRef.current === 0) return;

    finishEntregueRef.current = true;
    const segundos = Math.round(segundosRef.current / 1000);
    onFinishRef.current?.({ patternId: patternIdRef.current, seconds: segundos });
  }, []);

  /**
   * Volta para a biblioteca.
   */
  const handleVoltar = useCallback(() => {
    deliverFinish();
    onBack?.();
  }, [deliverFinish, onBack]);

  /**
   * F6-03 — marca o passo atual (mínimo: passo 0) como início do trecho.
   */
  const handleMarcarLoopInicio = useCallback(() => {
    const passo = Math.max(0, transportRef.current?.getState().step ?? 0);
    setLoopInicio(passo);
    transportRef.current?.setLoop(passo, loopFim);
  }, [loopFim]);

  /**
   * F6-03 — marca o passo atual como fim do trecho. Se o fim vem antes do
   * início (ou do pré-roll), avança o fim depois do início.
   */
  const handleMarcarLoopFim = useCallback(() => {
    let passo = Math.max(0, transportRef.current?.getState().step ?? 0);
    if (loopInicio !== null && passo <= loopInicio) passo = loopInicio + 1;
    setLoopFim(passo);
    transportRef.current?.setLoop(loopInicio, passo);
  }, [loopInicio]);

  /** F6-03 — limpa os marcadores do loop de trecho. */
  const handleSemLoop = useCallback(() => {
    setLoopInicio(null);
    setLoopFim(null);
    transportRef.current?.setLoop(null, null);
  }, []);

  /**
   * F6-03 — Pausar (em modo prático) ou Continuar (se estiver pausado).
   */
  const handlePausarRetomar = useCallback(() => {
    const transporte = transportRef.current;
    if (!transporte) return;

    if (estado?.status === "paused") {
      transporte.retomar();
    } else if (tocando && mode === "play") {
      transporte.pausar();
    }
  }, [estado, tocando, mode]);

  /** F6-03 — loop de trecho ativo quando os dois marcadores estão definidos. */
  const loopAtivo =
    loopInicio !== null && loopFim !== null && loopFim > loopInicio;

  /** F6-06 — teclado MIDI conectado (Web MIDI). */
  const [midiConectado, setMidiConectado] = useState(false);
  const [midiSuportado, setMidiSuportado] = useState(() => supportsWebMidi());
  const midiDesconectadoRef = useRef(null);

  const [microfoneConectado, setMicrofoneConectado] = useState(false);
  const [microfoneSuportado, setMicrofoneSuportado] = useState(() =>
    supportsMicrophoneInput()
  );
  const microfoneDesconectadoRef = useRef(null);
  /** Microfones disponíveis (preenchidos após a permissão). */
  const [microfones, setMicrofones] = useState([]);
  /** Microfone escolhido; persistido para a próxima visita. */
  const [microfoneEscolhido, setMicrofoneEscolhido] = useState(() => {
    try {
      return globalThis.localStorage?.getItem("12notas:microfone") ?? "";
    } catch {
      return "";
    }
  });

  /**
   * F6-06 — Conecta/Desconecta o teclado MIDI (Web MIDI): as notas do
   * teclado disparam as notas da tela (`transporte.pressMidi`).
   */
  const handleTecladoMidi = useCallback(async () => {
    if (midiConectado) {
      midiDesconectadoRef.current?.();
      midiDesconectadoRef.current = null;
      setMidiConectado(false);
      return;
    }

    const desconectar = await connectMidi({
      onNote: ({ midi }) => transportRef.current?.pressMidi(midi),
    });

    if (!desconectar) {
      setMidiSuportado(false);
      return;
    }

    midiDesconectadoRef.current = desconectar;
    setMidiConectado(true);
  }, [midiConectado]);

  /** Desconecta o teclado MIDI ao desmontar a tela. */
  useEffect(() => () => midiDesconectadoRef.current?.(), []);

  /**
   * Tolerância do microfone: se o aluno acertar só parte do checkpoint e
   * continuar tentando, o restante é completado depois de um tempo.
   *
   * O microfone não tem a precisão do MIDI; prender o aluno num acorde que
   * ele não consegue fechar trava o estudo. Só dispara depois de ele ter
   * acertado ao menos uma nota do checkpoint e nada mudar nesse intervalo.
   */
  const toleranciaRef = useRef(null);
  const agendarTolerancia = useCallback(() => {
    const transporte = transportRef.current;
    if (!transporte) return;

    const atual = transporte.getState();
    if (atual.status !== "paused" || atual.pending.length === 0) return;
    if (toleranciaRef.current?.indice === atual.checkpointIndex) return;

    clearTimeout(toleranciaRef.current?.timer);
    const pendentes = [...atual.pending].sort((a, b) => a - b);
    const timer = setTimeout(() => {
      const agora = transportRef.current?.getState();
      if (!agora || agora.status !== "paused") return;
      const atuais = [...agora.pending].sort((a, b) => a - b);
      if (JSON.stringify(atuais) !== JSON.stringify(pendentes)) return;
      for (const midi of atuais) agora.pressMidi(midi, { silencioso: true });
    }, 1500);

    toleranciaRef.current = { indice: atual.checkpointIndex, timer };
  }, []);

  /** F6-07 — Conecta/Desconecta o microfone (Web Audio API): o áudio do
   * microfone é analisado e as notas detectadas disparam
   * `transportRef.current?.pressMidi(midi)`, permitindo usar um piano
   * acústico ou qualquer teclado físico sem necessidade de MIDI.
   */
  const abrirMicrofone = useCallback(async (deviceId) => {
    const desconectar = await connectMicrophone({
      deviceId,
      // Notas esperadas do checkpoint atual: com 2+, a detecção é de acorde.
      alvoNotas: () => transportRef.current?.getState().pending ?? [],
      onNote: ({ midi }) => {
        const transporte = transportRef.current;
        if (!transporte) return;

        // Só escuta quando o app está parado ou esperando o aluno: enquanto
        // ele toca, o próprio som do app voltaria pelo microfone (laço).
        if (transporte.getState().status === "running") return;

        muteMicrophoneDetection();
        destacarNotaDoMicrofone(midi);
        // O piano real já soou esta nota: não tocar de volta pelo app.
        transporte.pressMidi(midi, { silencioso: true });
        agendarTolerancia();
      },
    });

    if (!desconectar) return false;

    microfoneDesconectadoRef.current = desconectar;
    setMicrofoneConectado(true);
    // Agora que há permissão, os nomes dos microfones ficam visíveis.
    setMicrofones(await listarMicrofones());
    return true;
  }, [destacarNotaDoMicrofone, agendarTolerancia]);

  const fecharMicrofone = useCallback(() => {
    microfoneDesconectadoRef.current?.();
    microfoneDesconectadoRef.current = null;
    setMicrofoneConectado(false);
  }, []);

  const handleMicrofone = useCallback(async () => {
    if (microfoneConectado) {
      fecharMicrofone();
      return;
    }

    const abriu = await abrirMicrofone(microfoneEscolhido);
    if (!abriu) setMicrofoneSuportado(false);
  }, [microfoneConectado, microfoneEscolhido, abrirMicrofone, fecharMicrofone]);

  /** Troca o microfone de entrada; se já estiver conectado, reconecta. */
  const handleTrocarMicrofone = useCallback(
    async (deviceId) => {
      setMicrofoneEscolhido(deviceId);
      try {
        globalThis.localStorage?.setItem("12notas:microfone", deviceId);
      } catch {
        // Sem storage: a escolha vale só nesta visita.
      }
      if (microfoneConectado) {
        fecharMicrofone();
        await abrirMicrofone(deviceId);
      }
    },
    [microfoneConectado, abrirMicrofone, fecharMicrofone],
  );

  /** Desconecta o microfone e limpa destaques/tolerância ao desmontar. */
  useEffect(
    () => () => {
      microfoneDesconectadoRef.current?.();
      clearTimeout(micPressedTimerRef.current);
      clearTimeout(toleranciaRef.current?.timer);
    },
    [],
  );

  /**
   * Cria o transporte e é dona do seu timer.
   *
   * O transporte não cria relógio próprio: quem chama `tick()` é este
   * `setInterval`, a cada 25 ms. O `cleanup` cancela o intervalo e descarta
   * o transporte, para o som não continuar "fantasma" depois de sair da tela.
   */
  useEffect(() => {
    const transporte = createPatternTransport({
      pattern: patternEfetivo,
      bpm: bpmInicialRef.current,
      mode,
      onState: (estadoTransporte) => {
        statusRef.current = estadoTransporte.status;
        setEstado(estadoTransporte);
      },
    });

    transportRef.current = transporte;
    segundosRef.current = 0;
    setEstado(null);

    const timer = setInterval(() => {
      const transporteAtual = transportRef.current;
      if (!transporteAtual) return;

      if (statusRef.current === "running") {
        segundosRef.current += TICK_MS;
      }

      transporteAtual.tick();
    }, TICK_MS);

    return () => {
      clearInterval(timer);
      transportRef.current?.dispose();
      transportRef.current = null;
    };
  }, [patternEfetivo, mode]);

  /**
   * F6-03 — mantém os marcadores do loop de trecho no transporte: na
   * criação e a cada mudança dos botões "Início/Fim do loop".
   */
  useEffect(() => {
    transportRef.current?.setLoop(loopInicio, loopFim);
  }, [loopInicio, loopFim]);

  /**
   * BPM muda sem recriar o transporte: o `setBpm` dele re-ancora o relógio
   * no passo atual sem perder sincronia nem reiniciar o padrão. (Mudar a
   * lista de deps do efeito de criação deixaria isto fora de propósito.)
   * Também atualiza o ref de criação: trocar de mão recria o transporte
   * com o BPM que o aluno vê na tela, não com o do arquivo original.
   */
  useEffect(() => {
    bpmInicialRef.current = bpm;
    transportRef.current?.setBpm(bpm);
  }, [bpm]);

  /**
   * Relógio contínuo só para a aba de notas caindo.
   *
   * Lê o `elapsedMs` do transporte (relógio de áudio) e repassa para a
   * vista de notas caindo. Não roda nas outras abas: o pentagrama (VexFlow)
   * e a grade não precisam de um relógio ao vivo e não devem re-renderizar
   * a cada intervalo.
   */
  useEffect(() => {
    if (tab !== "caindo" && tab !== "pentagrama") {
      setElapsedMs(0);
      return undefined;
    }

    const transporte = transportRef.current;
    if (!transporte) return undefined;

    const timer = setInterval(() => {
      // Lê o transporte atual a cada tick: ele é recriado (e o anterior
      // descartado) sempre que o modo muda, e o relógio deve seguir o novo.
      const transporteAtual = transportRef.current;
      if (transporteAtual) setElapsedMs(transporteAtual.getState().elapsedMs);
    }, 50);

    return () => clearInterval(timer);
  }, [tab]);

  /**
   * Registra o tempo praticado sempre que a tela desmontar — saia o aluno
   * pelo botão Voltar, pela barra inferior ou por outra rota.
   * O `finishEntregueRef` garante que `onFinish` não entregue duas vezes.
   */
  useEffect(() => {
    return () => {
      deliverFinish();
    };
  }, [deliverFinish]);

  const statusLabel = rotuloDoStatus(estado?.status ?? "idle", mode);

  return (
    <div className="space-y-5">
      <Button variant="ghost" onClick={handleVoltar} className="mb-4">
        <ArrowLeft className="h-4 w-4 shrink-0 mr-2" />
        Voltar
      </Button>

      <PageHeader
        eyebrow="Partitura"
        title={title}
        subtitle={description || undefined}
        action={<Badge tone="amber">{LEVEL_LABELS[level] ?? level}</Badge>}
      />

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
        <Button
          variant={tab === "pentagrama" ? "primary" : "ghost"}
          onClick={() => setTab("pentagrama")}
        >
          Pentagrama
        </Button>
        <Button
          variant={tab === "completa" ? "primary" : "ghost"}
          onClick={() => setTab("completa")}
        >
          <FileText className="h-4 w-4 shrink-0 mr-1.5" />
          Partitura completa
        </Button>
        <Button
          variant={tab === "caindo" ? "primary" : "ghost"}
          onClick={() => setTab("caindo")}
        >
          Notas caindo
        </Button>
        <Button
          variant={tab === "grade" ? "primary" : "ghost"}
          onClick={() => setTab("grade")}
        >
          Grade
        </Button>
      </div>

      <div className="space-y-2">
        <div data-row="modo" className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
            <Button
              variant={mode === "play" ? "primary" : "ghost"}
              onClick={() => setMode("play")}
            >
              <Play className="h-4 w-4 shrink-0" /> Ouvir
            </Button>
            <Button
              variant={mode === "wait" ? "primary" : "ghost"}
              onClick={() => setMode("wait")}
            >
              Esperar
            </Button>
          </div>

          {hasBothHands ? (
            <div
              role="group"
              aria-label="Mãos"
              className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1"
            >
              <Button
                variant={mao === "ambas" ? "primary" : "ghost"}
                onClick={() => setMao("ambas")}
              >
                Ambas
              </Button>
              <Button
                variant={mao === "direita" ? "primary" : "ghost"}
                onClick={() => setMao("direita")}
              >
                Só direita
              </Button>
              <Button
                variant={mao === "esquerda" ? "primary" : "ghost"}
                onClick={() => setMao("esquerda")}
              >
                Só esquerda
              </Button>
            </div>
          ) : null}

          {/* F6-03 — Loop de trecho: marca o passo atual como início/fim do
              trecho que se repete. */}
          <div
            role="group"
            aria-label="Loop de trecho"
            className="flex max-w-full flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1"
          >
            <Button
              variant={loopAtivo ? "primary" : "ghost"}
              onClick={handleMarcarLoopInicio}
              className="shrink-0 rounded-lg px-2"
            >
              <Play className="h-4 w-4 shrink-0 mr-1" />
              Início do loop
            </Button>
            <Button
              variant="ghost"
              onClick={handleMarcarLoopFim}
              disabled={loopInicio === null}
              className="shrink-0 rounded-lg px-2"
            >
              <Square className="h-4 w-4 shrink-0 mr-1" />
              Fim do loop
            </Button>
            <Button
              variant="ghost"
              onClick={handleSemLoop}
              disabled={!loopInicio && !loopFim}
              className="shrink-0 rounded-lg px-2"
            >
              Sem loop
            </Button>
          </div>
        </div>

        {/* Linha de transporte: os mesmos controles nas mesmas posições em
            qualquer estado. A pausa tem slot fixo e os rótulos que mudam de
            texto têm largura fixa, para nada deslocar durante o estudo. */}
        <div data-row="transporte" className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1"
            aria-label="Andamento"
          >
            <button
              type="button"
              onClick={() => setBpm((atual) => clampBpm(atual - 1))}
              disabled={bpm <= MIN_BPM}
              aria-label="Diminuir andamento em 1 BPM"
              className="grid h-11 w-11 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-20 px-1 text-center font-mono text-sm font-bold tabular-nums text-slate-100">
              {bpm}
              <span className="ml-1 text-[10px] font-semibold text-slate-500">BPM</span>
            </span>
            <button
              type="button"
              onClick={() => setBpm((atual) => clampBpm(atual + 1))}
              disabled={bpm >= MAX_BPM}
              aria-label="Aumentar andamento em 1 BPM"
              className="grid h-11 w-11 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(event) => setBpm(clampBpm(Number(event.target.value)))}
            aria-label="Andamento em BPM"
            className="h-11 w-28 accent-amber-500"
          />

          {/* Volume do piano sem estouro: slider 0–100%, persistido. Só o
              piano; metrônomo, trilha e bateria não são afetados. */}
          <div
            role="group"
            className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-1"
            aria-label="Volume do piano"
          >
            <span className="px-1 text-[10px] font-semibold uppercase text-slate-500">Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(pianoVolume * 100)}
              onChange={(event) => {
                const volume = clampPianoVolume(Number(event.target.value) / 100);
                setPianoVolumeState(volume);
                setPianoVolume(volume);
              }}
              aria-label="Volume do piano em porcentagem"
              aria-valuetext={`${Math.round(pianoVolume * 100)}%`}
              className="h-11 w-28 accent-amber-500"
            />
            <span className="min-w-12 px-1 text-right font-mono text-sm font-bold tabular-nums text-slate-100">
              {Math.round(pianoVolume * 100)}%
            </span>
          </div>

          <div
            role="group"
            className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1"
            aria-label="Zoom na leitura (segundos)"
          >
            <button
              type="button"
              onClick={() => zoomWindow(-1)}
              disabled={windowSeconds <= WINDOW_CHOICES[0]}
              aria-label="Diminuir a janela de leitura"
              className="grid h-11 w-11 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="px-1 font-mono text-sm font-bold tabular-nums text-slate-100">
              {windowSeconds} s
            </span>
            <button
              type="button"
              onClick={() => zoomWindow(1)}
              disabled={windowSeconds >= WINDOW_CHOICES[WINDOW_CHOICES.length - 1]}
              aria-label="Aumentar a janela de leitura"
              className="grid h-11 w-11 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Slot sempre renderizado: parado, pausado ou tocando, ocupa a
              mesma caixa e os vizinhos nunca se deslocam. */}
          <div
            data-slot="pausa"
            className="flex h-11 w-32 shrink-0 items-center justify-center"
          >
            {tocando && mode === "play" && estado?.status === "running" && (
              <Button onClick={handlePausarRetomar} variant="ghost" className="w-full px-2">
                <Pause className="h-4 w-4 shrink-0 mr-2" /> Pausar
              </Button>
            )}
            {estado?.status === "paused" && (
              <Button onClick={handlePausarRetomar} variant="ghost" className="w-full px-2">
                <Play className="h-4 w-4 shrink-0 mr-2" /> Continuar
              </Button>
            )}
          </div>

          <Button onClick={handleComecarParar} data-acao="transporte" className="w-32 shrink-0">
            {tocando ? (
              <>
                <Square className="h-4 w-4 shrink-0" /> Parar
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0" /> Começar
              </>
            )}
          </Button>

          {/* F6-06 — conexão com teclado MIDI USB (Web MIDI). */}
          <Button
            onClick={handleTecladoMidi}
            variant="ghost"
            disabled={!midiSuportado}
            data-acao="midi"
            className="h-11 w-64 max-w-full shrink-0 whitespace-nowrap"
          >
            <Keyboard className="h-4 w-4 shrink-0 mr-2" />
            {midiConectado ? "Desconectar teclado MIDI" : "Conectar teclado MIDI"}
          </Button>

          {/* F6-07 — conexão com microfone (Web Audio API). */}
          <Button
            onClick={handleMicrofone}
            variant="ghost"
            disabled={!microfoneSuportado}
            data-acao="microfone"
            className="h-11 w-64 max-w-full shrink-0 whitespace-nowrap"
          >
            <Mic className="h-4 w-4 shrink-0 mr-2" />
            {microfoneConectado ? "Desconectar microfone" : "Conectar microfone"}
          </Button>

          {/* Escolha do microfone de entrada: o padrão do sistema pode ser um
              dispositivo virtual (ex.: BlackHole) que não capta som. */}
          {microfoneSuportado && microfones.length > 0 ? (
            <select
              value={microfoneEscolhido}
              onChange={(event) => handleTrocarMicrofone(event.target.value)}
              aria-label="Microfone de entrada"
              data-acao="microfone-escolha"
              className="h-11 max-w-full shrink rounded-xl border border-slate-800 bg-slate-900 px-2 text-xs text-slate-200"
            >
              <option value="">Microfone padrão do sistema</option>
              {microfones.map((microfone) => (
                <option key={microfone.id} value={microfone.id}>
                  {microfone.label}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {/* Status em linha própria e com altura reservada: o texto muda de
            estado sem empurrar a partitura e o teclado para cima/baixo.
            `data-status` separa este status do loading do ScoreView. */}
        <p
          role="status"
          data-status="modulo-midi"
          className="min-h-5 text-[11px] text-slate-500"
        >
          {statusLabel}
        </p>

        {!midiSuportado && (
          <p className="text-[11px] text-slate-500">
            Este navegador não suporta Web MIDI — use um navegador com
            suporte a teclado MIDI.
          </p>
        )}
      </div>

      <Card className="w-full min-h-[420px] flex flex-col gap-4">
        {tab === "pentagrama" && (
          <ScoreView
            pattern={patternEfetivo}
            staff={staff}
            highlight={pending}
            highlightStep={pendingStep}
            progress={progressoPentagrama}
            currentStep={passoAtual}
          />
        )}
        {tab === "completa" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-400">
                Partitura completa para leitura
              </p>
              <button
                type="button"
                onClick={() => setFullScoreOpen(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                Tela cheia
              </button>
            </div>
            {(pattern?.pdfUrl || pattern?.attachments?.length > 0) && (
              <ScoreViewer
                pdfUrl={pattern.pdfUrl ?? null}
                attachments={pattern.attachments ?? []}
                title={title}
                heightClassName="h-[52vh]"
              />
            )}
            <div className="max-h-[55vh] overflow-y-auto rounded-lg">
              <ScoreView
                layout="page"
                pattern={patternEfetivo}
                staff={staff}
                highlight={pending}
                highlightStep={pendingStep}
              />
            </div>
          </div>
        )}
        {tab === "caindo" && (
          <FallingNotes
            ref={caindoRef}
            pattern={patternEfetivo}
            bpm={bpm}
            notes={notasCaindo}
            highlight={pending}
            highlightStep={pendingStep}
            onPress={handlePressMidi}
            height={300}
            elapsedMs={elapsedMs}
            startMidi={startTeclado}
            whiteCount={whiteCount}
            windowSeconds={windowSeconds}
            style={estiloCaindo ?? undefined}
          />
        )}
        {tab === "grade" && (
          <PatternGrid
            pattern={patternEfetivo}
            grid={grid}
            highlight={pending}
            highlightStep={pendingStep}
            onPress={handlePressMidi}
          />
        )}

        {/* O teclado virtual é o instrumento do aluno. As alturas do
            checkpoint pendente ficam acesas (anel âmbar) para ele saber o
            que tocar a seguir. `pressedExibidos` acende as teclas que ele
            segura e as que estão soando do padrão. A janela começa na faixa
            da peça e não se move sozinha durante a execução: os botões ‹ ›
            — que a deslocam em 12 semitons — são a única forma de movê-la. */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => moverTeclado(-1)}
            disabled={inicioTecladoTarget <= 21}
            aria-label="Janela de baixo (12 semitons)"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div
            ref={tecladoContainerRef}
            className="min-w-0 flex-1"
            style={{ marginTop: margemPiano || undefined }}
          >
            <PianoKeyboard
              startMidi={startTeclado}
              whiteCount={whiteCount}
              highlight={pending}
              pressed={pressedExibidos}
              onPress={handleKeyboardPress}
              onRelease={handleKeyboardRelease}
            />
          </div>
          <button
            type="button"
            onClick={() => moverTeclado(1)}
            disabled={inicioTecladoTarget >= inicioMaximoTeclado}
            aria-label="Janela de cima (12 semitons)"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

      </Card>

      {videoRefs.length > 0 && <ReferenceVideos videos={videoRefs} />}

      {fullScoreOpen && (
        <div
          className="fixed inset-0 z-[70] flex flex-col bg-slate-950"
          role="dialog"
          aria-modal="true"
          aria-label={`Partitura completa: ${title}`}
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 px-4 py-2.5">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-100">
              {title} — Partitura completa
            </p>
            <button
              type="button"
              onClick={() => setFullScoreOpen(false)}
              autoFocus
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
            >
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
              Fechar
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="mx-auto max-w-5xl">
              <ScoreView
                layout="page"
                pattern={patternEfetivo}
                staff={staff}
                highlight={pending}
                highlightStep={pendingStep}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
