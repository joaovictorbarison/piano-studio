/**
 * Metrônomo da sessão de prática (F1-18).
 *
 * A parte de áudio fica em `src/lib/metronome.js`. Aqui cuidamos só da
 * interface: andamento, compasso, volume, iniciar/parar e o destaque visual
 * do tempo atual.
 */

import { useEffect, useRef, useState } from "react";
import {
  ChevronUp,
  Maximize,
  Minimize,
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
import { BackingSelector } from "./BackingSelector.jsx";
import { TrackPlayer } from "./TrackPlayer.jsx";
import { classNames } from "../lib/classNames.js";
import { getGroove } from "../data/grooveCatalog.js";
import { DrumPlayer } from "../lib/drumPlayer.js";
import {
  describeAccompaniment,
  normalizeAccompaniment,
} from "../lib/backing.js";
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
  normalizeCountInBars,
  normalizeSubdivision,
  normalizeMetronomeSound,
} from "../lib/metronome.js";

const BPM_PRESETS = [60, 80, 100, 120];
const SUBDIVISIONS = [
  { id: "none", label: "Nenhuma" },
  { id: "eighth", label: "Colcheia" },
  { id: "triplet", label: "Tercinas" },
];
const CLICK_SOUNDS = [
  { id: "woodblock", label: "Madeira" },
  { id: "bell", label: "Campainha" },
  { id: "electronic", label: "Eletrônico" },
];

/**
 * `initial` permite começar com os ajustes da última sessão da rotina.
 * `onChange` avisa a tela sempre que um ajuste muda, para a sessão salvar
 * esses valores ao concluir.
 * `onCollapse`, quando informado, mostra um botão para recolher o metrônomo
 * no próprio cabeçalho — o padrão para telas que alternam recolhido/aberto.
 * `bpmSignal`, quando informado, ajusta o andamento sempre que o objeto
 * muda — a tela envia um novo objeto a cada troca de exercício.
 */
export function Metronome({
  initial = null,
  onChange = null,
  className = "",
  audioTracks = [],
  onCollapse = null,
  bpmSignal = null,
  backingSelectorDisabled = false,
}) {
  const initialAccompaniment = normalizeAccompaniment(initial ?? {});
  const [bpm, setBpm] = useState(() => clampBpm(initial?.bpm ?? DEFAULT_BPM));
  const [signature, setSignature] = useState(() =>
    TIME_SIGNATURES.some((entry) => entry.id === initial?.signature)
      ? initial.signature
      : DEFAULT_TIME_SIGNATURE,
  );
  const [volume, setVolume] = useState(() =>
    clampVolume(initial?.volume ?? 0.8),
  );
  const [grooveId, setGrooveId] = useState(() =>
    initialAccompaniment.kind === "drum" ? initialAccompaniment.id : null,
  );
  const [audioTrackId, setAudioTrackId] = useState(() =>
    initialAccompaniment.kind === "track" ? initialAccompaniment.id : null,
  );
  const [drumVolume, setDrumVolume] = useState(() =>
    clampVolume(initial?.drumVolume ?? 0.7),
  );
  const [countInBars, setCountInBars] = useState(() =>
    normalizeCountInBars(initial?.countInBars, Boolean(initial?.grooveId)),
  );
  const [subdivision, setSubdivision] = useState(() =>
    normalizeSubdivision(initial?.subdivision),
  );
  const [sound, setSound] = useState(() =>
    normalizeMetronomeSound(initial?.sound),
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [countInPlaying, setCountInPlaying] = useState(false);
  const [error, setError] = useState("");

  const engineRef = useRef(null);
  const drumPlayerRef = useRef(null);
  const trackPlayerRef = useRef(null);
  const lastAudibleVolumeRef = useRef(volume > 0 ? volume : 0.8);
  const beatsPerBar = getBeatsPerBar(signature);

  const selectedTrack =
    audioTracks.find((track) => track.id === audioTrackId) ?? null;
  // Se a faixa escolhida sumiu da biblioteca, o transporte volta a "sem
  // acompanhamento" sem precisar de um efeito que reescreva o estado.
  const activeAudioTrackId = selectedTrack ? audioTrackId : null;
  const activeGrooveId = activeAudioTrackId ? null : grooveId;
  const audioTrackName = selectedTrack?.name ?? "";
  const audioTrackMode = selectedTrack?.mode ?? "original";
  const accompaniment = normalizeAccompaniment({
    grooveId: activeGrooveId,
    audioTrackId: activeAudioTrackId,
  });
  const accompanimentLabel = describeAccompaniment({
    grooveId: activeGrooveId,
    audioTrackId: activeAudioTrackId,
    audioTrackName,
    audioTrackMode,
    bpm,
    signature,
  });

  /**
   * Cria o motor de áudio uma vez por montagem.
   *
   * O `cleanup` para o motor quando o painel sai da tela — por exemplo, ao
   * fechar o metrônomo ou concluir a sessão. Ele cancela os cliques já
   * agendados e encerra os osciladores que ainda iam tocar, e solta a
   * referência local do contexto. Sem isso, o clique continuaria tocando
   * "fantasma".
   *
   * O `AudioContext` em si não é fechado aqui: ele é compartilhado com o app
   * inteiro (`src/lib/audioContext.js`) e só é fechado por
   * `closeAudioContext()`, no encerramento do app. Fechá-lo aqui mataria o
   * áudio das outras telas.
   */
  useEffect(() => {
    const engine = new MetronomeEngine({
      onBeat: (index, _isAccent, meta) => {
        setBeat(index);
        setCountInPlaying(Boolean(meta?.countIn));
      },
      onScheduleBeat: (time, beatIndex, seconds, drumBarIndex) => {
        drumPlayerRef.current?.scheduleBeat(
          time,
          beatIndex,
          seconds,
          drumBarIndex,
        );
      },
      onStop: () => {
        drumPlayerRef.current?.stop();
        setCountInPlaying(false);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      drumPlayerRef.current?.dispose();
      drumPlayerRef.current = null;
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
    engineRef.current?.update({
      bpm,
      beatsPerBar,
      volume,
      drumVolume,
      grooveId: activeGrooveId,
      countInBars: activeGrooveId ? countInBars : 0,
      subdivision,
      sound,
    });

    // A bateria agenda cada batida na hora; o novo volume vale para as
    // próximas batidas, sem precisar reiniciar o groove.
    drumPlayerRef.current?.setVolume(drumVolume);
  }, [
    bpm,
    beatsPerBar,
    volume,
    drumVolume,
    activeGrooveId,
    countInBars,
    subdivision,
    sound,
  ]);

  // Ajuste derivado durante a renderização ("prop changed" no React):
  // reaplica o BPM pedido pela tela a cada troca de sinal. `lastBpmSignal`
  // compara o objeto recebido — a tela envia um novo objeto a cada troca.
  // Compara por conteúdo, não por identidade: mesmo que o objeto chegue
  // recriado, o BPM só muda quando id ou valor mudam.
  const [lastBpmSignal, setLastBpmSignal] = useState(null);
  if (
    bpmSignal
    && (bpmSignal.bpm !== lastBpmSignal?.bpm || bpmSignal.id !== lastBpmSignal?.id)
  ) {
    setLastBpmSignal(bpmSignal);
    if (Number.isFinite(Number(bpmSignal.bpm))) {
      setBpm(clampBpm(Number(bpmSignal.bpm)));
    }
  }

  /**
   * Mantém a faixa no mesmo andamento do clique.
   *
   * O plano de reprodução recalcula a taxa (com o tom preservado quando o
   * navegador permite) sem pausar o áudio.
   */
  useEffect(() => {
    trackPlayerRef.current?.setBpm(bpm);
  }, [bpm]);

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
      grooveId: activeGrooveId,
      audioTrackId: activeAudioTrackId,
      audioTrackName,
      audioTrackMode,
      drumVolume,
      countInBars: activeGrooveId ? countInBars : 0,
      subdivision,
      sound,
    });
  }, [
    bpm,
    signature,
    volume,
    activeGrooveId,
    activeAudioTrackId,
    audioTrackName,
    audioTrackMode,
    drumVolume,
    countInBars,
    subdivision,
    sound,
    onChange,
  ]);

  const handleToggle = async () => {
    const engine = engineRef.current;
    if (!engine || busy) return;

    if (running) {
      engine.stop();
      drumPlayerRef.current?.stop();
      trackPlayerRef.current?.pause();
      setRunning(false);
      setBeat(-1);
      return;
    }

    setError("");
    setBusy(true);

    try {
      let player = null;

      if (activeAudioTrackId) {
        const played = await trackPlayerRef.current?.play(bpm);

        if (played === false) {
          setError("Arquivo não está neste aparelho.");
          return;
        }
      }

      if (activeGrooveId) {
        const context = await engine.ensureContext();

        if (!context) {
          setError("Este navegador não conseguiu iniciar o áudio.");
          return;
        }

        const groove = getGroove(activeGrooveId);
        player = new DrumPlayer({
          context,
          kit: groove?.kit ?? "brush",
          grooveId: activeGrooveId,
          volume: drumVolume,
        });

        const loaded = await player.load();

        if (!loaded.ok) {
          setError(
            "Não foi possível carregar a bateria. O metrônomo continua disponível.",
          );
          player = null;
        }
      }

      drumPlayerRef.current?.dispose();
      drumPlayerRef.current = player;

      const started = await engine.start({
        bpm,
        beatsPerBar,
        volume,
        drumVolume,
        grooveId: player ? activeGrooveId : null,
        countInBars: player ? countInBars : 0,
        subdivision,
        sound,
      });

      if (!started) {
        trackPlayerRef.current?.pause();
        setError("Este navegador não conseguiu iniciar o áudio.");
        return;
      }

      setRunning(true);
    } catch {
      trackPlayerRef.current?.pause();
      setError("Não foi possível iniciar o metrônomo.");
    } finally {
      setBusy(false);
    }
  };

  /**
   * Troca o acompanhamento e mantém os controles coerentes:
   * - bateria exige 4/4 e liga a contagem por padrão;
   * - faixa usa o compasso dela (a reprodução chega na próxima tarefa);
   * - "sem" limpa os dois.
   */
  const handleAccompanimentChange = ({ kind, id }) => {
    if (kind === "drum") {
      setGrooveId(id);
      setAudioTrackId(null);
      setSignature("4/4");
      setCountInBars(1);
      return;
    }

    if (kind === "track") {
      const track = audioTracks.find((entry) => entry.id === id);
      setAudioTrackId(id);
      setGrooveId(null);
      setCountInBars(0);
      if (track?.timeSignature) setSignature(track.timeSignature);
      return;
    }

    setGrooveId(null);
    setAudioTrackId(null);
    setCountInBars(0);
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

  // Solicitação/aceite para o modo tela cheia usando a Fullscreen API.
  useEffect(() => {
    if (!fullscreen) {
      if (document.fullscreenElement === document.documentElement) {
        return undefined;
      }
      // Não estamos pedindo a API neste fluxo; apenas reagimos a changes do usuário.
      return undefined;
    }

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setFullscreen(false);
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => setFullscreen(false));
    }

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [fullscreen]);

  if (fullscreen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Metrônomo em tela cheia"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-slate-100"
      >
        <header className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/80">
              Sessão em andamento
            </p>
            <h1 className="text-sm font-bold text-amber-200">Metrônomo</h1>
          </div>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen();
              setFullscreen(false);
            }}
            aria-label="Sair da tela cheia"
            className="grid min-h-12 min-w-12 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800"
          >
            <Minimize className="h-5 w-5" />
          </button>
        </header>

        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">
          {running ? (countInPlaying ? "Contagem" : "Tocando") : "Iniciar"}
        </p>
        <div className="flex items-baseline gap-3 tracking-tight text-slate-50">
          <span className="text-8xl font-bold leading-none tabular-nums">{bpm}</span>
          <span className="text-3xl font-semibold text-amber-400">BPM</span>
        </div>
        <p className="text-sm text-slate-500">
          {signature} · {TIME_SIGNATURES.find((entry) => entry.id === signature)?.beatsPerBar ?? 4} tempos/compasso
        </p>

        <Button
          onClick={handleToggle}
          variant={running ? "secondary" : "primary"}
          disabled={busy}
          className="mt-2 w-48 text-lg"
        >
          {running ? "Parar" : "Iniciar"}
        </Button>

        <div className="flex flex-wrap justify-center gap-4">
          {Array.from({ length: beatsPerBar }, (_, index) => {
            const active = running && beat === index;
            const isAccent = index === 0;
            return (
              <span
                key={index}
                aria-label={`Tempo ${index + 1}`}
                className={classNames(
                  "grid h-24 w-24 place-items-center rounded-full border-2 text-3xl font-bold transition motion-reduce:transform-none sm:h-28 sm:w-28",
                  active && isAccent &&
                    "scale-110 border-amber-300 bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/30",
                  active && !isAccent &&
                    "scale-105 border-slate-100 bg-slate-100 text-slate-900",
                  !active && isAccent &&
                    "border-amber-500/40 bg-amber-500/5 text-amber-300/70",
                  !active &&
                    !isAccent &&
                    "border-slate-700 bg-slate-900 text-slate-500",
                )}
              >
                {index + 1}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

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

        <div className="flex items-center gap-2">
          <Badge tone={running ? "green" : "slate"}>
            {running ? (countInPlaying ? "Contagem" : "tocando") : "parado"}
          </Badge>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            aria-label="Ver metrônomo em tela cheia"
            title="Tela cheia"
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800"
          >
            <Maximize className="h-5 w-5" />
          </button>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Recolher metrônomo"
              title="Recolher"
              className="grid h-11 w-11 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {!backingSelectorDisabled && (
        <BackingSelector
          audioTracks={audioTracks}
          value={accompaniment}
          onChange={handleAccompanimentChange}
          disabled={running || busy}
        />
      )}

      {accompanimentLabel && (
        <p className="mt-2 text-[11px] text-slate-500">{accompanimentLabel}</p>
      )}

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
            Subdivisão
          </p>
          <div
            role="group"
            aria-label="Subdivisão entre batidas"
            className="mt-1.5 grid grid-cols-3 gap-1"
          >
            {SUBDIVISIONS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSubdivision(entry.id)}
                aria-label={`Subdividir tempo em ${entry.label}`}
                aria-pressed={subdivision === entry.id}
                disabled={Boolean(activeAudioTrackId)}
                className={classNames(
                  "min-h-11 min-w-11 rounded-lg border text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40",
                  subdivision === entry.id
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>
          {activeAudioTrackId && (
            <p className="mt-1 text-[10px] text-slate-500">
              Divisão vem da faixa enviada.
            </p>
          )}
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Timbre
          </p>
          <div
            role="group"
            aria-label="Timbre do clique"
            className="mt-1.5 grid grid-cols-3 gap-1"
          >
            {CLICK_SOUNDS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSound(entry.id)}
                aria-label={`Som de ${entry.label.toLowerCase()}`}
                aria-pressed={sound === entry.id}
                className={classNames(
                  "min-h-11 min-w-11 rounded-lg border text-[11px] font-bold transition",
                  sound === entry.id
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        <div className={activeGrooveId ? "" : "sm:col-span-2"}>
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
                disabled={Boolean(activeAudioTrackId)}
                className={classNames(
                  "min-h-11 min-w-11 rounded-lg border text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40",
                  signature === entry.id
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
                )}
              >
                {entry.id}
              </button>
            ))}
          </div>
          {activeAudioTrackId && (
            <p className="mt-1 text-[10px] text-slate-500">
              O compasso vem da faixa enviada.
            </p>
          )}
        </div>

        {(activeGrooveId || activeAudioTrackId) && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Entrada
            </p>
            <button
              type="button"
              onClick={() => setCountInBars((previous) => (previous ? 0 : 1))}
              aria-pressed={countInBars === 1}
              className={classNames(
                "mt-1.5 min-h-11 w-full rounded-lg border px-3 text-xs font-bold transition",
                countInBars === 1
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                  : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
              )}
            >
              Contagem de 1 compasso
            </button>
          </div>
        )}
      </div>

      {activeAudioTrackId && selectedTrack && (
        <TrackPlayer
          ref={trackPlayerRef}
          track={selectedTrack}
          bpm={bpm}
          running={running}
          onError={setError}
          onReady={() => setError("")}
        />
      )}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-1">
        <div className={activeGrooveId ? "" : "col-span-2 sm:col-span-1"}>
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

        {activeGrooveId && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Volume da bateria
              </p>
              <span className="font-mono text-[11px] font-semibold text-slate-400">
                {Math.round(drumVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(drumVolume * 100)}
              onChange={(event) =>
                setDrumVolume(clampVolume(Number(event.target.value) / 100))
              }
              aria-label="Volume da bateria"
              aria-valuetext={`${Math.round(drumVolume * 100)}%`}
              className="mt-1.5 h-11 w-full cursor-pointer touch-pan-y touch-pinch-zoom accent-amber-500"
            />
          </div>
        )}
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
