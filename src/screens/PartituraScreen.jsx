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
import { ArrowLeft, Play } from "lucide-react";

import { createPatternTransport } from "../lib/patternPlayer.js";
import { patternCheckpoints, patternNotes } from "../lib/pattern.js";
import {
  patternToFalling,
  patternToGrid,
  patternToStaff,
  stepTimeSeconds,
} from "../lib/patternViews.js";
import { noteName } from "../lib/pianoPlayer.js";
import { FallingNotes } from "../components/FallingNotes.jsx";
import { PatternGrid } from "../components/PatternGrid.jsx";
import { PianoKeyboard } from "../components/PianoKeyboard.jsx";
import { ScoreView } from "../components/ScoreView.jsx";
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
  const { id: patternId, title, description, level, bpm } = pattern;
  const [tab, setTab] = useState("caindo"); // "pentagrama" | "caindo" | "grade"
  const [mode, setMode] = useState("wait"); // "play" | "wait"

  const transportRef = useRef(null);
  const passoRef = useRef(0);
  const ultimoCheckpointRef = useRef(null);
  const statusRef = useRef("idle");
  /** Tempo praticado desde o último (re)início, em milissegundos. */
  const segundosRef = useRef(0);

  const [estado, setEstado] = useState(null);

  const checkpoints = useMemo(() => patternCheckpoints(pattern), [pattern]);
  const staff = useMemo(() => patternToStaff(pattern), [pattern]);
  const notasCaindo = useMemo(() => patternToFalling(pattern, bpm), [pattern, bpm]);
  const grid = useMemo(() => patternToGrid(pattern), [pattern]);
  const { startMidi, octaves } = tecladoDoPattern(pattern);

  const totalCheckpoints = checkpoints.length;
  const concluidos = Math.min(Math.max(estado?.checkpointIndex ?? 0, 0), totalCheckpoints);
  const concluidosLista = checkpoints.slice(0, concluidos);
  const pending = estado?.pending ?? [];

  /** O tempo do passo atual, em milissegundos — desloca as notas caindo. */
  const passo = estado?.step ?? 0;
  const bpmAtual = estado?.bpm ?? bpm;
  const elapsedMs = Math.max(0, Math.round(stepTimeSeconds(pattern, passo, bpmAtual) * 1000));

  /**
   * O aluno tocou uma altura (teclado, nota caindo ou bloco da grade).
   * O som é responsabilidade do transporte: `pressMidi` já toca a nota.
   */
  const handlePressMidi = useCallback((midi) => {
    transportRef.current?.pressMidi(midi);
  }, []);

  const handleRepetir = useCallback(() => {
    const transporte = transportRef.current;
    if (!transporte) return;

    segundosRef.current = 0;
    transporte.stop();
    transporte.start();
  }, []);

  /**
   * Volta para a biblioteca, entregando o tempo praticado ao App.
   */
  const handleVoltar = useCallback(() => {
    const segundos = Math.round(segundosRef.current / 1000);
    onFinish?.({ patternId, seconds: segundos });
    onBack?.();
  }, [patternId, onFinish, onBack]);

  /**
   * Cria o transporte e é dona do seu timer.
   *
   * O transporte não cria relógio próprio: quem chama `tick()` é este
   * `setInterval`, a cada 25 ms. O `cleanup` cancela o intervalo e descarta
   * o transporte, para o som não continuar "fantasma" depois de sair da tela.
   */
  useEffect(() => {
    const transporte = createPatternTransport({
      pattern,
      bpm,
      mode,
      onStep: (step) => {
        passoRef.current = step;
      },
      onCheckpoint: (checkpoint) => {
        ultimoCheckpointRef.current = checkpoint;
      },
      onState: (estadoTransporte) => {
        statusRef.current = estadoTransporte.status;
        setEstado(estadoTransporte);
      },
    });

    transportRef.current = transporte;
    segundosRef.current = 0;
    transporte.start();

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
  }, [pattern, bpm, mode]);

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
        <p className="text-[11px] text-slate-500">{statusLabel}</p>
      </div>

      <Card className="min-h-[420px] flex flex-col gap-4">
        {tab === "pentagrama" && (
          <ScoreView pattern={pattern} staff={staff} highlight={pending} />
        )}
        {tab === "caindo" && (
          <FallingNotes
            pattern={pattern}
            bpm={bpm}
            notes={notasCaindo}
            highlight={pending}
            onPress={handlePressMidi}
            height={300}
            elapsedMs={elapsedMs}
          />
        )}
        {tab === "grade" && (
          <PatternGrid
            pattern={pattern}
            grid={grid}
            onPress={handlePressMidi}
            highlight={pending}
          />
        )}

        {/* O teclado virtual é o instrumento do aluno. As alturas do
            checkpoint pendente ficam acesas (anel âmbar) para ele saber o
            que tocar a seguir. */}
        <PianoKeyboard
          startMidi={startMidi}
          octaves={octaves}
          highlight={pending}
          onPress={handlePressMidi}
        />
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

        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="ghost" onClick={handleVoltar} className="flex-1 sm:flex-none">
            <ArrowLeft className="h-4 w-4 shrink-0 mr-2" />
            Voltar
          </Button>
          <Button onClick={handleRepetir} className="flex-1 sm:flex-none">
            Repetir
          </Button>
        </div>
      </footer>
    </div>
  );
}
