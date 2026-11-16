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
 * @param {{ patternId: string, seconds: number }} props.onFinish Avvisa o tempo praticado ao sair.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Minus, Play, Plus, Square } from "lucide-react";

import { MAX_BPM, MIN_BPM, clampBpm } from "../lib/metronome.js";
import { createPatternTransport } from "../lib/patternPlayer.js";
import {
  patternCheckpoints,
  patternNotes,
  stepAtTime,
  stepsPerBar,
} from "../lib/pattern.js";
import {
  patternToEvents,
  patternToFalling,
  patternToGrid,
  patternToStaff,
} from "../lib/patternViews.js";
import { noteName } from "../lib/pianoPlayer.js";
import { soundingNow } from "../lib/soundingNow.js";
import { FallingNotes } from "../components/FallingNotes.jsx";
import { PatternGrid } from "../components/PatternGrid.jsx";
import { PianoKeyboard } from "../components/PianoKeyboard.jsx";
import { ScoreView, BARS_PER_PAGE } from "../components/ScoreView.jsx";
import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";

/** O timer do transporte: um `tick` a cada 25 ms (40 vezes por segundo). */
const TICK_MS = 25;

/** Teclas brancas, por classe de altura (semitom dentro da oitava). */
const WHITE_PITCHES = [0, 2, 4, 5, 7, 9, 11];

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
 * O alcance do teclado virtual: cobre as alturas do padrão com uma oitava
 * de margem para baixo, começando sempre numa tecla branca.
 *
 * @param {Object} pattern
 * @returns {{ startMidi: number, octaves: number }}
 */
function tecladoDoPattern(pattern) {
  const alturas = patternNotes(pattern)
    .map((nota) => nota.midi[0])
    .filter((midi) => typeof midi === "number" && Number.isFinite(midi));

  if (alturas.length === 0) return { startMidi: 48, octaves: 2 };

  // O limite inferior começa uma oitava abaixo da altura mais grave.
  let startMidi = Math.max(21, Math.min(...alturas) - 12);

  // A primeira tecla é uma branca no ou abaixo desse limite.
  while (
    startMidi > 21 &&
    !WHITE_PITCHES.includes(((startMidi % 12) + 12) % 12)
  ) {
    startMidi -= 1;
  }

  const maisAguda = Math.min(108, Math.max(...alturas) + 12);
  const octaves = Math.max(1, Math.ceil((maisAguda - startMidi + 1) / 12));

  return { startMidi, octaves: Math.min(4, octaves) };
}

export function PartituraScreen({ pattern, onBack, onFinish }) {
  const { id: patternId, title, description, level, bpm: bpmDoPattern } = pattern;
  const [tab, setTab] = useState("caindo"); // "pentagrama" | "caindo" | "grade"
  const [mode, setMode] = useState("wait"); // "play" | "wait"
  const [bpm, setBpm] = useState(() => clampBpm(bpmDoPattern));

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
  /** Tempo decorrido do transporte, lido continuamente pelo relógio de áudio. */
  const [elapsedMs, setElapsedMs] = useState(0);
  /** Qual mão está ativa (filtro de vozes no padrão inteiro). */
  const [mao, setMao] = useState("ambas"); // "ambas" | "direita" | "esquerda"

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
  const [windowSeconds, setWindowSeconds] = useState(4);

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
    () => (soandoAtivo ? soundingNow(eventos, elapsedMs / 1000) : []),
    [eventos, elapsedMs, soandoAtivo],
  );

  // Teclado acende sozinho: quem toca (o aluno ou o padrão durante a
  // execução) aparece acesa — união sem duplicar.
  const pressedExibidos = useMemo(
    () => [...new Set([...pressed, ...soando])],
    [pressed, soando],
  );
  const grid = useMemo(() => patternToGrid(patternEfetivo), [patternEfetivo]);
  const tecladoDoPatternMemo = useMemo(() => tecladoDoPattern(pattern), [pattern]);
  const { startMidi: inicioPeca } = tecladoDoPatternMemo;

  // A janela do teclado: 4 oitavas, as mais graves por padrão. O aluno
  // pode levar a janela para qualquer parte do teclado com os botões —
  // a decisão do aluno prevalece sobre a automática (que é o modo inicial).
  const [octavesTeclado] = useState(4);
  const [inicioTeclado, setInicioTeclado] = useState(() => inicioPeca);
  const [modoTeclado, setModoTeclado] = useState("auto");

  const totalCheckpoints = checkpoints.length;
  const concluidos = Math.min(Math.max(estado?.checkpointIndex ?? 0, 0), totalCheckpoints);
  const concluidosLista = checkpoints.slice(0, concluidos);
  const pending = estado?.pending ?? [];

  // Teclado em modo automático: a janela segue a altura média do
  // checkpoint que o aluno precisa tocar. Ao clicar em ‹/›, o modo passa a
  // manual — a escolha do aluno prevalece, e o automático sai de cena.
  const WHITE_PITCHES = [0, 2, 4, 5, 7, 9, 11];

  function alignWhite(midi) {
    let m = midi;

    while (m > 21 && !WHITE_PITCHES.includes(((m % 12) + 12) % 12)) {
      m -= 1;
    }

    return Math.max(21, m);
  }

  const alvoAuto = useMemo(() => {
    if (pending.length === 0) return null;

    return Math.floor(pending.reduce((a, b) => a + b, 0) / pending.length);
  }, [pending]);

  useEffect(() => {
    if (modoTeclado !== "auto" || alvoAuto === null) return;

    setInicioTeclado((start) => {
      if (alvoAuto >= start && alvoAuto < start + 48) return start;

      const sugerido = alignWhite(alvoAuto - 24);

      return Math.max(21, Math.min(61, sugerido));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- alignWhite é estável
  }, [alvoAuto, modoTeclado]);

  /** Desloca a janela do teclado 12 semitons para um lado (modo manual). */
  const moverTeclado = useCallback((delta) => {
    setModoTeclado("manual");
    setInicioTeclado((start) => {
      const alvo = alignWhite(start + delta * 12);

      return Math.max(21, Math.min(61, alvo));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- alignWhite é estável
  }, []);

  /** Volta o teclado para o modo automático (segue o checkpoint). */
  const voltarAoTecladoAuto = useCallback(() => {
    setModoTeclado("auto");
  }, []);

  // O passo do checkpoint pendente: só notas nesse passo (e com altura
  // pendente) são realçadas — não todas as futuras com a mesma altura.
  const pendingStep = useMemo(
    () =>
      estado && estado.checkpointIndex < checkpoints.length
        ? (checkpoints[estado.checkpointIndex]?.step ?? null)
        : null,
    [estado, checkpoints],
  );

  // Página do pentagrama: 1-based, 2 compassos por página.
  // O manual vence enquanto o aluno não clicar; a música avança → a página
  // resolve sozinha.
  const stepsPorCompasso = patternEfetivo
    ? stepsPerBar(patternEfetivo)
    : 1;
  const passoAtual = useMemo(
    () => stepAtTime(patternEfetivo, bpm, elapsedMs / 1000),
    [patternEfetivo, bpm, elapsedMs],
  );
  const totalCompassos = Math.max(Number(patternEfetivo?.bars) || 1, 1);
  const compassoAtual = Math.min(
    Math.floor(passoAtual / stepsPorCompasso) + 1,
    totalCompassos,
  );
  const paginaAutoInicio =
    Math.floor((compassoAtual - 1) / BARS_PER_PAGE) * BARS_PER_PAGE + 1;
  const [paginaManual, setPaginaManual] = useState(null);

  useEffect(() => {
    setPaginaManual(null);
  }, [paginaAutoInicio, patternEfetivo]);

  const paginaAtual = paginaManual ?? paginaAutoInicio;
  const paginaFim = Math.min(
    paginaAtual + BARS_PER_PAGE - 1,
    totalCompassos,
  );

  const irParaPagina = useCallback(
    (delta) => {
      setPaginaManual((atual) => {
        const base = atual ?? paginaAutoInicio;
        const total = Math.ceil(totalCompassos / BARS_PER_PAGE);
        const indice = Math.round((base - 1) / BARS_PER_PAGE) + delta;

        return Math.max(0, Math.min(total - 1, indice)) * BARS_PER_PAGE + 1;
      });
    },
    [paginaAutoInicio, totalCompassos],
  );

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
    if (tab !== "caindo") {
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

  const statusLabel = STATUS_LABELS[estado?.status ?? "idle"] ?? "";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Partitura"
        title={title}
        subtitle={description || undefined}
        action={<Badge tone="amber">{LEVEL_LABELS[level] ?? level}</Badge>}
      />

      <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1">
        <Button
          variant={tab === "pentagrama" ? "primary" : "ghost"}
          onClick={() => setTab("pentagrama")}
        >
          Pentagrama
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

      <div className="flex flex-wrap items-center gap-2">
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
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="px-1 font-mono text-sm font-bold tabular-nums text-slate-100">
            {bpm}
            <span className="ml-1 text-[10px] font-semibold text-slate-500">BPM</span>
          </span>
          <button
            type="button"
            onClick={() => setBpm((atual) => clampBpm(atual + 1))}
            disabled={bpm >= MAX_BPM}
            aria-label="Aumentar andamento em 1 BPM"
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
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
          className="h-2 w-28 accent-amber-500"
        />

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
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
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
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <Button onClick={handleComecarParar} className="shrink-0">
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

        <p className="text-[11px] text-slate-500">{statusLabel}</p>
      </div>

      <Card className="min-h-[420px] flex flex-col gap-4">
        {tab === "pentagrama" && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Compasso{" "}
                <kbd className="rounded border border-slate-700 px-1 font-mono text-slate-300">
                  {paginaAtual}
                </kbd>
                {"–"}
                <kbd className="rounded border border-slate-700 px-1 font-mono text-slate-300">
                  {paginaFim}
                </kbd>
                {" "}de {totalCompassos}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => irParaPagina(-1)}
                  disabled={paginaAtual <= 1}
                  aria-label="Página anterior"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => irParaPagina(1)}
                  disabled={paginaFim >= totalCompassos}
                  aria-label="Próxima página"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <ScoreView
              pattern={patternEfetivo}
              staff={staff}
              highlight={pending}
              highlightStep={pendingStep}
              pageStart={paginaAtual}
            />
          </div>
        )}
        {tab === "caindo" && (
          <FallingNotes
            pattern={patternEfetivo}
            bpm={bpm}
            notes={notasCaindo}
            highlight={pending}
            highlightStep={pendingStep}
            onPress={handlePressMidi}
            height={300}
            elapsedMs={elapsedMs}
            startMidi={inicioTeclado}
            octaves={octavesTeclado}
            windowSeconds={windowSeconds}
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
            segura e as que estão soando do padrão. Os botões ‹ › mudam a
            janela de 4 oitavas em qualquer direção — a escolha do aluno
            prevalece; em modo automático, a janela segue o checkpoint. */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => moverTeclado(-1)}
            disabled={inicioTeclado <= 21}
            aria-label="Janela de baixo (12 semitons)"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          {modoTeclado === "auto" ? (
            <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
              Auto
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <PianoKeyboard
              startMidi={inicioTeclado}
              octaves={octavesTeclado}
              highlight={pending}
              pressed={pressedExibidos}
              onPress={handleKeyboardPress}
              onRelease={handleKeyboardRelease}
            />
          </div>
          <button
            type="button"
            onClick={() => moverTeclado(1)}
            disabled={inicioTeclado >= 61}
            aria-label="Janela de cima (12 semitons)"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {modoTeclado === "manual" ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={voltarAoTecladoAuto}
              className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20"
            >
              Seguir as notas automaticamente
            </button>
          </div>
        ) : null}
      </Card>

      <footer className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {concluidosLista.map((checkpoint, index) => (
            <Badge key={index} tone="amber">
              {checkpoint.midis.map((midi) => noteName(midi)).join(" + ")
            }
            </Badge>
          ))}
          {concluidosLista.length === 0 && (
            <span className="text-[11px] text-slate-500">
              Nenhum checkpoint concluído
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-slate-200">{concluidos}</span>
          <span className="text-slate-500">/</span>
          <span className="font-semibold text-slate-200">{totalCheckpoints}</span>
          <span className="text-slate-500">
            checkpoint{concluidos !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex w-full sm:w-auto">
          <Button variant="ghost" onClick={handleVoltar} className="flex-1 sm:flex-none">
            <ArrowLeft className="h-4 w-4 shrink-0 mr-2" />
            Voltar
          </Button>
        </div>
      </footer>
    </div>
  );
}
