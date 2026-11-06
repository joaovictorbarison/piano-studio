/**
 * Metrônomo da sessão de prática (F1-18).
 *
 * A parte de áudio fica em `src/lib/metronome.js`. Aqui cuidamos só da
 * interface: andamento, compasso, volume, iniciar/parar e o destaque visual
 * do tempo atual.
 */

import { useEffect, useRef, useState } from "react";
import {
  Minus,
  Play,
  Plus,
  Square,
  Timer,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";

import { Badge, Button, Card } from "./ui.jsx";
import { classNames } from "../lib/classNames.js";
import {
  DEFAULT_BPM,
  DEFAULT_TIME_SIGNATURE,
  MAX_BPM,
  MIN_BPM,
  MetronomeEngine,
  TIME_SIGNATURES,
  clampBpm,
  clampVolume,
  getBeatsPerBar,
  getNextVolume,
} from "../lib/metronome.js";

const BPM_PRESETS = [60, 80, 100, 120];

/**
 * `initial` permite começar com os ajustes da última sessão da rotina.
 * `onChange` avisa a tela sempre que um ajuste muda, para a sessão salvar
 * esses valores ao concluir.
 */
export function Metronome({ initial = null, onChange = null, className = "" }) {
  const [bpm, setBpm] = useState(() => clampBpm(initial?.bpm ?? DEFAULT_BPM));
  const [signature, setSignature] = useState(() =>
    TIME_SIGNATURES.some((entry) => entry.id === initial?.signature)
      ? initial.signature
      : DEFAULT_TIME_SIGNATURE,
  );
  const [volume, setVolume] = useState(() =>
    clampVolume(initial?.volume ?? 0.8),
  );
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [error, setError] = useState("");

  const engineRef = useRef(null);
  const lastAudibleVolumeRef = useRef(volume > 0 ? volume : 0.8);
  const beatsPerBar = getBeatsPerBar(signature);

  /**
   * Cria o motor de áudio uma vez por montagem.
   *
   * O `cleanup` fecha o `AudioContext` quando o painel sai da tela — por
   * exemplo, ao fechar o metrônomo ou concluir a sessão. Sem isso, o som
   * continuaria tocando "fantasma".
   */
  useEffect(() => {
    const engine = new MetronomeEngine({
      onBeat: (index) => setBeat(index),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  /**
   * Mantém o motor em sincronia com os controles.
   *
   * Mudar o BPM ou o compasso enquanto toca não reinicia o som: o motor
   * apenas passa a agendar os próximos cliques com os novos valores.
   */
  useEffect(() => {
    engineRef.current?.update({ bpm, beatsPerBar, volume });
  }, [bpm, beatsPerBar, volume]);

  /**
   * Informa a tela sobre os ajustes atuais.
   *
   * A sessão guarda esses valores ao concluir, e a próxima sessão da mesma
   * rotina começa exatamente com eles.
   */
  useEffect(() => {
    onChange?.({
      bpm,
      signature,
      // Silenciar é temporário: a sessão guarda o último volume audível,
      // não o 0 do mudo.
      volume: volume > 0 ? volume : lastAudibleVolumeRef.current,
    });
  }, [bpm, signature, volume, onChange]);

  const handleToggle = async () => {
    const engine = engineRef.current;
    if (!engine || busy) return;

    if (running) {
      engine.stop();
      setRunning(false);
      setBeat(-1);
      return;
    }

    setError("");
    setBusy(true);

    try {
      const started = await engine.start({ bpm, beatsPerBar, volume });

      if (!started) {
        setError("Este navegador não conseguiu iniciar o áudio.");
        return;
      }

      setRunning(true);
    } catch {
      setError("Não foi possível iniciar o metrônomo.");
    } finally {
      setBusy(false);
    }
  };

  const changeSignature = (nextSignature) => {
    setSignature(nextSignature);
    setBeat(-1);
  };

  const adjustBpm = (delta) => {
    setBpm((previous) => clampBpm(previous + delta));
  };

  const handleVolumeChange = (nextVolume) => {
    const clamped = clampVolume(nextVolume);
    if (clamped > 0) lastAudibleVolumeRef.current = clamped;
    setVolume(clamped);
  };

  const toggleMute = () => {
    const next = getNextVolume(volume, lastAudibleVolumeRef.current);
    if (next > 0) lastAudibleVolumeRef.current = next;
    setVolume(next);
  };

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <Card className={className}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Metrônomo</h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              O primeiro tempo de cada compasso é mais agudo.
            </p>
          </div>
        </div>

        <Badge tone={running ? "green" : "slate"}>
          {running ? "tocando" : "parado"}
        </Badge>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Andamento
          </p>
          <p className="mt-0.5 font-mono text-3xl font-bold tracking-tight text-slate-50">
            {bpm}
            <span className="ml-1 text-xs font-semibold text-slate-500">BPM</span>
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => adjustBpm(-1)}
            disabled={bpm <= MIN_BPM}
            aria-label="Diminuir andamento em 1 BPM"
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustBpm(1)}
            disabled={bpm >= MAX_BPM}
            aria-label="Aumentar andamento em 1 BPM"
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <input
        type="range"
        min={MIN_BPM}
        max={MAX_BPM}
        step={1}
        value={bpm}
        onChange={(event) => setBpm(clampBpm(event.target.value))}
        aria-label="Andamento em BPM"
        className="mt-2 h-11 w-full cursor-pointer touch-pan-y touch-pinch-zoom accent-amber-500"
      />

      <div className="flex flex-wrap gap-1.5">
        {BPM_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setBpm(preset)}
            aria-pressed={bpm === preset}
            className={classNames(
              "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 text-[11px] font-semibold transition",
              bpm === preset
                ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
            )}
          >
            {preset}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Compasso
          </p>
          <div
            role="group"
            aria-label="Compasso"
            className="mt-1.5 grid grid-cols-3 gap-1"
          >
            {TIME_SIGNATURES.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => changeSignature(entry.id)}
                aria-pressed={signature === entry.id}
                className={classNames(
                  "min-h-11 min-w-11 rounded-lg border text-xs font-bold transition",
                  signature === entry.id
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
                )}
              >
                {entry.id}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Volume
            </p>
            <div className="flex items-center gap-1">
              <span className="font-mono text-[11px] font-semibold text-slate-400">
                {Math.round(volume * 100)}%
              </span>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={
                  volume > 0
                    ? "Silenciar metrônomo"
                    : "Ativar som do metrônomo"
                }
                className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-800/60 hover:text-slate-200"
              >
                <VolumeIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            onChange={(event) =>
              handleVolumeChange(Number(event.target.value) / 100)
            }
            aria-label="Volume do metrônomo"
            aria-valuetext={`${Math.round(volume * 100)}%`}
            className="mt-1.5 h-11 w-full cursor-pointer touch-pan-y touch-pinch-zoom accent-amber-500"
          />
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-4">
        <div
          className="flex justify-center gap-2.5"
          aria-label={
            running
              ? `Tempo ${beat + 1} de ${beatsPerBar}`
              : "Metrônomo parado"
          }
        >
          {Array.from({ length: beatsPerBar }, (_, index) => {
            const isActive = running && beat === index;
            const isAccent = index === 0;

            return (
              <span
                key={index}
                className={classNames(
                  "grid h-9 w-9 place-items-center rounded-full border text-xs font-bold transition motion-reduce:transform-none sm:h-10 sm:w-10",
                  isActive && isAccent &&
                    "scale-110 border-amber-300 bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20",
                  isActive && !isAccent &&
                    "scale-105 border-slate-200 bg-slate-200 text-slate-900",
                  !isActive && isAccent &&
                    "border-amber-500/40 bg-amber-500/5 text-amber-300/70",
                  !isActive &&
                    !isAccent &&
                    "border-slate-700 bg-slate-900 text-slate-500",
                )}
              >
                {index + 1}
              </span>
            );
          })}
        </div>

        <p className="mt-2.5 text-center text-[10px] text-slate-500">
          {running
            ? `Tocando · ${bpm} BPM · ${signature}`
            : `${bpm} BPM · ${signature} · pronto para começar`}
        </p>
      </div>

      {error && (
        <p
          className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200"
          role="alert"
        >
          {error}
        </p>
      )}

      <Button
        onClick={handleToggle}
        variant={running ? "secondary" : "primary"}
        disabled={busy}
        className="mt-4 w-full"
      >
        {running ? (
          <>
            <Square className="h-4 w-4" />
            Parar
          </>
        ) : (
          <>
            <Play className="h-4 w-4 fill-current" />
            Iniciar
          </>
        )}
      </Button>
    </Card>
  );
}
