/**
 * Tela de sessão de prática.
 *
 * O cronômetro usa a diferença entre horários reais (timestamps), não apenas
 * um contador que soma 1 a cada segundo. Isso evita que o tempo “atrase”
 * quando o navegador reduz a atualização em segundo plano.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Music,
  Pause,
  Play,
  SkipForward,
  Square,
  Timer,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  ProgressDots,
} from "../components/ui.jsx";
import { Metronome } from "../components/Metronome.jsx";
import { ExerciseScore } from "../components/ExerciseScore.jsx";
import { ScoreViewer } from "../components/ScoreViewer.jsx";
import { isReadableAttachment } from "../lib/attachments.js";
import { pieceAttachments } from "../domain.js";
import { patternIdForItem } from "../lib/patternLookup.js";
import { getCatalogPlayback } from "../lib/catalogPlayability.js";
import { exerciseBpmKey } from "../lib/exerciseBpm.js";
import { clampBpm } from "../lib/metronome.js";

function formatClock(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function SessionScreen({
  routine,
  pieces = [],
  initialMetronome = null,
  audioTracks = [],
  exerciseBpmMemory = {},
  onExerciseBpmRecord = null,
  requestConfirm,
  onFinish,
  onCancel,
  onOpenPattern,
}) {
  const items = Array.isArray(routine?.items) ? routine.items : [];
  const [itemIndex, setItemIndex] = useState(0);
  const [running, setRunning] = useState(true);
  const [totalMs, setTotalMs] = useState(0);
  const [itemMs, setItemMs] = useState(0);
  const [results, setResults] = useState([]);
  const [note, setNote] = useState("");
  const [metronomeOpen, setMetronomeOpen] = useState(false);
  const [startedAt] = useState(() => new Date().toISOString());

  const lastTickRef = useRef(0);
  const finishingRef = useRef(false);
  const metronomeSettingsRef = useRef(null);

  const currentItem = items[itemIndex] ?? null;
  const currentPatternId = currentItem ? patternIdForItem(currentItem, pieces) : null;
  const partituraVisivel = Boolean(currentPatternId);
  // A peça do repertório vinculada a este item, com os anexos legíveis
  // (PDF ou fotos), para mostrar a partitura direto aqui — sem sair da sessão.
  const currentPiece = useMemo(() => {
    const id = currentItem?.pieceIds?.[0];
    return id ? (pieces.find((piece) => piece.id === id) ?? null) : null;
  }, [currentItem, pieces]);
  const currentPieceAttachments = useMemo(
    () => pieceAttachments(currentPiece).filter(isReadableAttachment),
    [currentPiece],
  );
  // Partitura tocável (MIDI/pattern) OU PDF de domínio público (kind: 'pdf').
  const scorePlayback = currentPiece ? getCatalogPlayback(currentPiece) : null;
  const kindPdf = scorePlayback?.kind === "pdf";
  const kindScore = scorePlayback?.kind === "score";
  const podeAbrirPartitura = Boolean(currentPatternId) || kindPdf || kindScore;
  const [scoreOpen, setScoreOpen] = useState(false);

  const currentExBpmKey = currentItem ? exerciseBpmKey(currentItem) : null;
  const rememberedBpm = currentExBpmKey
    ? exerciseBpmMemory?.[currentExBpmKey] ?? null
    : null;
  // Objeto estável entre re-renders do cronômetro (novo a cada tick) — a
  // reaplicação do BPM lembrado acontece só na troca de exercício.
  const bpmSignal = useMemo(
    () => (rememberedBpm ? { bpm: rememberedBpm, id: itemIndex } : null),
    [rememberedBpm, itemIndex],
  );

  /**
   * Grava na memória do app o andamento usado no exercício atual.
   *
   * Idempotente: ao avançar ou concluir, o mesmo valor é mesclado no
   * `settings.bpmByExercise` — não duplica, não perde o mais novo.
   */
  const flushCurrentItemBpm = useCallback(() => {
    if (!currentItem || !onExerciseBpmRecord) return;
    const key = exerciseBpmKey(currentItem);
    const bpm = metronomeSettingsRef.current?.bpm;
    if (!key || !Number.isFinite(Number(bpm))) return;
    onExerciseBpmRecord({ [key]: clampBpm(Number(bpm)) });
  }, [currentItem, onExerciseBpmRecord]);

  /**
   * O metrônomo avisa sempre que um ajuste muda. Guardamos em uma `ref`
   * (não em estado) porque esse valor só é necessário no momento de concluir
   * a sessão — mudá-lo não precisa redesenhar a tela.
   */
  const handleMetronomeChange = useCallback((settings) => {
    metronomeSettingsRef.current = settings;
  }, []);

  /**
   * A cada meio segundo, somamos o tempo real que passou desde o último
   * tick. Se o navegador atrasar, o próximo tick compensa a diferença.
   */
  useEffect(() => {
    if (!running) return undefined;

    lastTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = Math.max(0, now - lastTickRef.current);
      lastTickRef.current = now;
      setTotalMs((previous) => previous + delta);
      setItemMs((previous) => previous + delta);
    }, 500);

    return () => clearInterval(interval);
  }, [running]);

  /**
   * Soma o pedaço de tempo entre o último tick e o clique atual.
   *
   * Devolve os totais já corrigidos — em vez de só gravar no estado. Assim o
   * mesmo valor pode ser usado na hora (ex.: concluir a sessão) sem depender
   * da atualização assíncrona do React.
   */
  const flushElapsed = () => {
    if (!running) return { totalMs, itemMs };

    const now = Date.now();
    const previousTick = lastTickRef.current || now;
    const delta = Math.max(0, now - previousTick);
    lastTickRef.current = now;

    if (delta > 0) {
      setTotalMs((previous) => previous + delta);
      setItemMs((previous) => previous + delta);
    }

    return { totalMs: totalMs + delta, itemMs: itemMs + delta };
  };

  const handleToggle = () => {
    if (running) flushElapsed();
    setRunning((previous) => !previous);
  };

  /**
   * Encerra a sessão.
   *
   * `elapsed` vem de fora porque, no clique de concluir, o tempo já foi
   * calculado uma vez. Chamar de novo aqui perderia a diferença, já que o
   * estado do React ainda não teria sido atualizado.
   */
  const finishSession = async (nextResults = results, elapsed = flushElapsed()) => {
    flushCurrentItemBpm();
    if (finishingRef.current) return;

    const wasRunning = running;
    setRunning(false);

    if (elapsed.totalMs < 60000) {
      const shouldSave = await requestConfirm({
        title: "Sessão com menos de 1 minuto",
        description:
          "Você pode salvar assim mesmo ou voltar e continuar praticando para somar mais tempo.",
        confirmLabel: "Salvar assim",
        cancelLabel: "Continuar praticando",
      });
      if (!shouldSave) {
        if (wasRunning) setRunning(true);
        return;
      }
    }

    finishingRef.current = true;
    onFinish({
      routineId: routine?.id ?? null,
      routineTitle: routine?.title ?? "Prática livre",
      minutes: Math.max(1, Math.round(elapsed.totalMs / 60000)),
      startedAt,
      endedAt: new Date().toISOString(),
      completedItems: nextResults
        .filter((item) => item.completed)
        .map((item) => item.name),
      items: nextResults,
      metronome: metronomeSettingsRef.current,
      note,
    });
  };

  const handleNext = () => {
    flushCurrentItemBpm();
    const elapsed = flushElapsed();

    // Registra o tempo do exercício atual antes de avançar. É isso que
    // permite o detalhe da sessão mostrar quanto tempo cada um levou.
    const nextResults = currentItem
      ? [
          ...results,
          {
            name: currentItem.name,
            seconds: Math.round(elapsed.itemMs / 1000),
            completed: true,
            pieceIds: currentItem.pieceIds ?? [],
          },
        ]
      : results;

    const isLastItem = itemIndex >= items.length - 1;

    /**
     * No último exercício, não gravamos o resultado no estado antes de saber
     * se a sessão será salva. Se a pessoa escolher "Continuar praticando" e
     * concluir de novo, o exercício entraria duas vezes na lista.
     */
    if (currentItem && !isLastItem) setResults(nextResults);

    if (isLastItem) {
      finishSession(nextResults, elapsed);
      return;
    }

    setItemIndex((previous) => previous + 1);
    setItemMs(0);
    lastTickRef.current = Date.now();
  };

  const handleExit = async () => {
    if (finishingRef.current) return;

    const wasRunning = running;
    if (wasRunning) flushElapsed();
    setRunning(false);

    const shouldDiscard = await requestConfirm({
      title: "Sair sem salvar?",
      description:
        "O tempo e a anotação desta sessão serão descartados. Se quiser guardar, conclua a sessão antes de sair.",
      confirmLabel: "Sair sem salvar",
      cancelLabel: "Continuar praticando",
      tone: "danger",
    });

    if (shouldDiscard) {
      onCancel();
    } else if (wasRunning) {
      setRunning(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
              <Music className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80">
                Sessão em andamento
              </p>
              <h1 className="truncate text-sm font-bold">{routine?.title}</h1>
            </div>
          </div>

          <Button variant="ghost" onClick={handleExit} className="shrink-0 px-3">
            <Square className="h-3.5 w-3.5" />
            Sair
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 pb-10 sm:px-6 lg:py-8">
        <div>
          <Card className="w-full max-w-4xl mx-auto text-center">
          {items.length > 0 ? (
            <>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Exercício {itemIndex + 1} de {items.length}
              </p>
              <h2 className="mt-1 text-lg font-bold text-amber-200">
                {currentItem?.name ?? "Exercício"}
              </h2>
              {currentItem?.notes && (
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {currentItem.notes}
                </p>
              )}
              <div className="mt-3">
                <ProgressDots total={items.length} current={itemIndex} />
              </div>
            </>
          ) : (
            <>
              <Badge tone="blue">Prática livre</Badge>
              <h2 className="mt-2 text-lg font-bold text-slate-100">
                Estude no seu ritmo
              </h2>
            </>
          )}

          <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Tempo total da sessão
            </p>
            <p className="mt-1 font-mono text-5xl font-bold tracking-tight text-slate-50">
              {formatClock(totalMs)}
            </p>
            {items.length > 0 && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                Neste exercício: {formatClock(itemMs)}
              </p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={handleToggle}>
              {running ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              {running ? "Pausar" : "Retomar"}
            </Button>

            <Button onClick={handleNext}>
              {itemIndex >= items.length - 1 ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Concluir
                </>
              ) : (
                <>
                  <SkipForward className="h-4 w-4" />
                  Próximo
                </>
              )}
            </Button>
          </div>

          <p className="mt-3 text-[10px] leading-relaxed text-slate-600">
            O tempo continua contando até você pausar. Ao concluir, a sessão é
            salva neste aparelho.
          </p>
          </Card>

          {podeAbrirPartitura ? (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Partitura da peça
                </h2>
                <Button
                  variant="secondary"
                  className="min-h-8 shrink-0 px-2.5 text-xs"
                  onClick={() => {
                    if (currentPatternId) {
                      onOpenPattern?.(currentPatternId);
                    } else {
                      setScoreOpen((value) => !value);
                    }
                  }}
                >
                  <Music className="h-3.5 w-3.5" />
                  Abrir partitura
                </Button>
              </div>
              {partituraVisivel ? <ExerciseScore patternId={currentPatternId} fluid /> : null}
              {kindPdf ? (
                <div className={scoreOpen ? "mt-2" : ""}>
                  <ScoreViewer
                    pdfUrl={scorePlayback.src}
                    title={currentPiece?.title}
                    heightClassName="h-[52vh]"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {currentPieceAttachments.length > 0 ? (
            <div className="mt-4">
              <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Partitura da peça
              </h2>
              <ScoreViewer
                attachments={currentPieceAttachments}
                title={currentPiece?.title}
                heightClassName="h-[52vh]"
              />
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-4 lg:flex-row">
        {items.length > 0 && (
          <Card className="lg:flex-1">
            <h2 className="text-sm font-bold text-slate-100">Exercícios</h2>
            <div className="mt-3 space-y-2">
              {items.map((item, index) => {
                const isDone = index < itemIndex;
                const isCurrent = index === itemIndex;

                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                      isCurrent
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-100"
                        : "border-slate-800 bg-slate-950/40 text-slate-400"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border ${
                          isCurrent
                            ? "border-amber-400"
                            : "border-slate-700"
                        }`}
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate">{item.name}</span>
                    <span className="shrink-0 text-[10px] text-slate-500">
                      {routine?.id == null ? "livre" : `${item.minutes} min`}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <Card className="lg:flex-1">
          <label
            htmlFor="session-note"
            className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
          >
            Anotação da sessão
          </label>
          <textarea
            id="session-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="O que funcionou? O que ainda trava?"
            rows={3}
            className="mt-2 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
          />
          <p className="mt-2 text-[10px] leading-relaxed text-slate-600">
            Opcional. A anotação aparece no histórico da sessão.
          </p>
        </Card>
        </div>

        {/* O metrônomo fica montado: recolher só alterna a visibilidade,
            preservando andamento, volumes e o estado interno do metrônomo. */}
        <div id="session-metronome" hidden={!metronomeOpen}>
          <Metronome
            initial={initialMetronome}
            audioTracks={audioTracks}
            onChange={handleMetronomeChange}
            onCollapse={() => setMetronomeOpen(false)}
            bpmSignal={bpmSignal}
            className="mt-4"
          />
        </div>
        {!metronomeOpen && (
          <button
            type="button"
            onClick={() => setMetronomeOpen(true)}
            aria-expanded={false}
            aria-controls="session-metronome"
            className="mt-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-left transition hover:border-slate-700"
          >
            <span className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-800/70 text-amber-300">
                <Timer className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-slate-200">
                Metrônomo
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition" />
          </button>
        )}
      </main>
    </div>
  );
}
