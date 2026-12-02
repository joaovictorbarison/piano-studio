/**
 * Player de uma faixa enviada pelo aluno (F3).
 *
 * Usa o elemento `<audio>` do navegador, que já sabe tocar MP3, M4A, WAV,
 * OGG, AAC e FLAC sem biblioteca extra. A velocidade muda por
 * `playbackRate`; o tom é preservado por `preservesPitch` quando o navegador
 * oferece essa propriedade.
 *
 * O play/pause fica no metrônomo — este componente expõe os métodos por `ref`
 * para o transporte único continuar sendo o metrônomo.
 */

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { AlertTriangle, Disc3, Repeat, RotateCcw } from "lucide-react";

import { classNames } from "../lib/classNames.js";
import {
  applyPlaybackPlan,
  getPlaybackPlan,
  loadAudioTrack,
  releaseAudioElement,
  supportsPitchPreservation,
} from "../lib/audioTracks.js";

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function TrackPlayer({
  track,
  bpm,
  running = false,
  onError,
  onReady,
  ref,
}) {
  const audioRef = useRef(null);
  const urlRef = useRef(null);
  /**
   * O suporte a tom preservado é uma característica do navegador: detectamos
   * uma vez, no protótipo, e não no elemento que nós mesmos alteramos.
   */
  const pitchSupportedRef = useRef(null);
  const [src, setSrc] = useState("");
  const [missing, setMissing] = useState(false);
  const [duration, setDuration] = useState(track?.durationSec ?? 0);
  const [currentTime, setCurrentTime] = useState(0);
  const [loop, setLoop] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [plan, setPlan] = useState(null);

  const trackId = track?.id ?? "";

  // O aluno pode sobrescrever o modo salvo pelo professor na hora de tocar:
  // "Seguir metrônomo" acelera/retarda com o BPM; "Tempo original" mantém a
  // gravação. O modo salvo no banco é o inicial, mas não é persistido aqui.
  const [localMode, setLocalMode] = useState(track?.mode ?? "original");

  const planMode = localMode;

  useEffect(() => {
    let cancelled = false;
    // O elemento existe depois da primeira renderização; guardamos a
    // referência para o cleanup pausar exatamente este áudio.
    const audio = audioRef.current;

    setMissing(false);
    setSrc("");
    setPlan(null);
    setCurrentTime(0);
    setDuration(track?.durationSec ?? 0);

    if (!trackId) return undefined;

    loadAudioTrack(trackId).then((result) => {
      if (cancelled) return;

      if (!result.ok) {
        setMissing(true);
        onError?.("Arquivo não está neste aparelho.");
        return;
      }

      const url = URL.createObjectURL(result.blob);
      urlRef.current = url;
      setSrc(url);
      // O áudio voltou a ficar disponível (inclusive depois de "Enviar
      // novamente"): o transporte pode limpar o aviso de arquivo ausente.
      onReady?.();
    });

    return () => {
      cancelled = true;

      // Pausa antes de soltar a URL: sem isso, o áudio pode continuar
      // tocando escondido quando o painel ou a sessão sai da tela.
      releaseAudioElement(audio);

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
    // `onError` é um setter estável; o efeito depende da faixa e da revisão,
    // que muda quando o aluno reenvia o arquivo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackId, track?.durationSec, track?.revision]);

  const applyPlan = (nextBpm) => {
    const audio = audioRef.current;
    if (!audio || !track) return null;

    if (pitchSupportedRef.current === null) {
      pitchSupportedRef.current = supportsPitchPreservation();
    }

    const nextPlan = getPlaybackPlan({
      mode: planMode,
      originalBpm: track.originalBpm,
      targetBpm: nextBpm,
      pitchSupported: pitchSupportedRef.current,
    });

    setPlan(nextPlan);
    applyPlaybackPlan(audio, nextPlan);

    return nextPlan;
  };

  const play = async (nextBpm = bpm) => {
    const audio = audioRef.current;
    if (missing || !audio || !src) return false;

    const nextPlan = applyPlan(nextBpm);
    audio.volume = volume;
    audio.loop = loop;

    try {
      await audio.play();
      return nextPlan !== null;
    } catch {
      onError?.("Não foi possível tocar a faixa.");
      return false;
    }
  };

  const pause = () => {
    audioRef.current?.pause();
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
  };

  const setBpm = (nextBpm) => {
    applyPlan(nextBpm);
  };

  useImperativeHandle(ref, () => ({ play, pause, restart, setBpm }));

  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = loop;
  }, [loop]);

  const modeLabel =
    localMode === "follow" ? "Segue o metrônomo" : "Tempo original";

  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-3">
      <audio
        ref={audioRef}
        src={src || undefined}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={(event) => {
          const value = Number(event.currentTarget.duration);
          if (Number.isFinite(value) && value > 0) setDuration(value);
        }}
        onTimeUpdate={(event) =>
          setCurrentTime(Number(event.currentTarget.currentTime) || 0)
        }
        onEnded={() => setCurrentTime(0)}
      />

      <div className="flex items-center gap-2">
        <Disc3 className="h-4 w-4 shrink-0 text-amber-300" />
        <p className="truncate text-xs font-bold text-slate-100">
          {track?.name ?? "Faixa"}
        </p>
        <span className="ml-auto shrink-0 rounded-full border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
          {modeLabel}
        </span>
        <button
          type="button"
          onClick={() =>
            setLocalMode((previous) => (previous === "follow" ? "original" : "follow"))
          }
          aria-pressed={localMode === "follow"}
          className={`min-h-11 min-w-11 rounded-full border px-2 py-1 text-[10px] font-semibold transition ${
            localMode === "follow"
              ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
              : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
          }`}
          title={
            localMode === "follow"
              ? "Desligar: tocar no tempo original"
              : "Ligar: seguir o metrônomo"
          }
        >
          {localMode === "follow" ? "Seguir" : "Original"}
        </button>
      </div>

      {missing ? (
        <p
          className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200"
          role="alert"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Arquivo não está neste aparelho. Envie a faixa novamente.
        </p>
      ) : (
        <>
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            {formatTime(currentTime)} / {formatTime(duration)}
            {running ? " · tocando" : ""}
          </p>

          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              aria-pressed={loop}
              onClick={() => setLoop((previous) => !previous)}
              className={classNames(
                "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold transition",
                loop
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                  : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
              )}
            >
              <Repeat className="h-4 w-4" />
              Repetir
            </button>

            <button
              type="button"
              onClick={restart}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-800 px-3 text-[11px] font-semibold text-slate-400 transition hover:bg-slate-800/60 hover:text-slate-200"
            >
              <RotateCcw className="h-4 w-4" />
              Recomeçar
            </button>
          </div>

          <div className="mt-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Volume da faixa
              </p>
              <span className="font-mono text-[11px] font-semibold text-slate-400">
                {Math.round(volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(volume * 100)}
              onChange={(event) => {
                const next = Number(event.target.value) / 100;
                setVolume(next);
                if (audioRef.current) audioRef.current.volume = next;
              }}
              aria-label="Volume da faixa"
              aria-valuetext={`${Math.round(volume * 100)}%`}
              className="mt-1 h-11 w-full cursor-pointer touch-pan-y touch-pinch-zoom accent-amber-500"
            />
          </div>

          {!src && (
            <p className="mt-1 text-[11px] text-slate-500" role="status">
              Carregando o áudio desta faixa…
            </p>
          )}

          {plan?.warning && (
            <p
              className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200"
              role="status"
            >
              {plan.warning}
            </p>
          )}
        </>
      )}
    </div>
  );
}
