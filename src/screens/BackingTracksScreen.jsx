/**
 * Tela "Backing tracks" (F3).
 *
 * Reúne o transporte (metrônomo com bateria ou faixa) e uma biblioteca única:
 * os seis grooves prontos, as faixas do aluno e as faixas compartilhadas pelo
 * professor. Cada item tem um botão "Usar" que o coloca no transporte, então
 * não existem mais listas duplicadas de acompanhamento. O áudio das faixas
 * fica neste aparelho; a tela avisa quando um arquivo não está mais
 * disponível e baixa as faixas do professor sob demanda.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Disc3,
  ListMusic,
  Play,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";

import { AudioTrackForm } from "../components/AudioTrackForm.jsx";
import { Metronome } from "../components/Metronome.jsx";
import { Badge, Button, Card, EmptyState, PageHeader } from "../components/ui.jsx";
import { GROOVES } from "../data/grooveCatalog.js";
import { loadAudioTrack } from "../lib/audioTracks.js";
import { baixarFaixaDoProfessor } from "../lib/backingTracksCloud.js";
import { classNames } from "../lib/classNames.js";
import { formatSeconds } from "../lib/stats.js";

const KIT_LABELS = {
  brush: "Escovas",
  stick: "Baquetas",
};

const FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "grooves", label: "Baterias prontas" },
  { id: "tracks", label: "Minhas faixas" },
];

function chipClasses(isActive) {
  return classNames(
    "inline-flex min-h-11 items-center justify-center rounded-full border px-3.5 text-xs font-semibold transition",
    isActive
      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
      : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
  );
}

function initialForGroove(groove) {
  return {
    bpm: groove.bpm.default,
    signature: "4/4",
    volume: 0.8,
    grooveId: groove.id,
    drumVolume: 0.7,
    countInBars: 1,
    audioTrackId: null,
    audioTrackName: "",
    audioTrackMode: "original",
  };
}

function initialForTrack(track) {
  return {
    bpm: track.originalBpm,
    signature: track.timeSignature,
    volume: 0.8,
    grooveId: null,
    drumVolume: 0.7,
    countInBars: 0,
    audioTrackId: track.id,
    audioTrackName: track.name,
    audioTrackMode: track.mode,
  };
}

export function BackingTracksScreen({
  audioTracks = [],
  professorTracks = [],
  isProfessor = false,
  onAddTrack,
  onRemoveTrack,
  onResendTrack,
  onBack,
}) {
  const [transportKey, setTransportKey] = useState(0);
  const [transportInitial, setTransportInitial] = useState(() =>
    initialForGroove(GROOVES[0]),
  );
  const [activeItem, setActiveItem] = useState(() => ({
    kind: "groove",
    id: GROOVES[0].id,
  }));
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [missingIds, setMissingIds] = useState(() => new Set());
  const [resendError, setResendError] = useState("");
  const resendInputRef = useRef(null);
  const pendingResendIdRef = useRef(null);

  /**
   * Mescla faixas do aluno e do professor com a origem de cada uma.
   *
   * O metadado pode ter vindo de um backup importado: o nome fica no JSON,
   * mas o áudio não viaja com ele. A tela mostra "Enviar novamente".
   */
  const mergedTracks = useMemo(
    () => [
      ...audioTracks.map((track) => ({ ...track, origin: "aluno" })),
      ...professorTracks.map((track) => ({ ...track, origin: "professor" })),
    ],
    [audioTracks, professorTracks],
  );

  /**
   * Confere quais faixas ainda têm Blob neste aparelho.
   *
   * O metadado pode ter vindo de um backup importado: o nome fica no JSON,
   * mas o áudio não viaja com ele. A tela mostra "Enviar novamente" para as
   * faixas do aluno e "Baixar" para as faixas do professor.
   */
  useEffect(() => {
    let cancelled = false;

    async function checkTracks() {
      const results = await Promise.all(
        mergedTracks.map(async (track) => ({
          id: track.id,
          ok: (await loadAudioTrack(track.id)).ok,
        })),
      );

      if (cancelled) return;

      setMissingIds(
        new Set(results.filter((result) => !result.ok).map((result) => result.id)),
      );
    }

    checkTracks();

    return () => {
      cancelled = true;
    };
  }, [mergedTracks]);

  /**
   * Espelha o que está no transporte para marcar "Em uso" na biblioteca.
   *
   * O callback é estável de propósito: o metrônomo o chama em um efeito que
   * depende dele, e uma função nova a cada renderização criaria um ciclo.
   */
  const handleTransportChange = useCallback((next) => {
    const kind = next?.audioTrackId
      ? "track"
      : next?.grooveId
        ? "groove"
        : "none";
    const id = next?.audioTrackId ?? next?.grooveId ?? null;

    setActiveItem((previous) =>
      previous.kind === kind && previous.id === id ? previous : { kind, id },
    );
  }, []);

  const handleUseNone = () => {
    remountTransport({
      bpm: transportInitial.bpm,
      signature: transportInitial.signature,
      volume: transportInitial.volume,
      grooveId: null,
      drumVolume: transportInitial.drumVolume,
      countInBars: transportInitial.countInBars,
      audioTrackId: null,
      audioTrackName: "",
      audioTrackMode: "original",
    });
    setActiveItem({ kind: "none", id: null });
  };

  const remountTransport = (initial) => {
    setTransportInitial(initial);
    setTransportKey((previous) => previous + 1);
  };

  const markAvailable = (trackId) =>
    setMissingIds((previous) => {
      if (!previous.has(trackId)) return previous;
      const next = new Set(previous);
      next.delete(trackId);
      return next;
    });

  const handleUseGroove = (groove) => {
    remountTransport(initialForGroove(groove));
    setActiveItem({ kind: "groove", id: groove.id });
  };

  const handleUseTrack = async (track) => {
    try {
      // Faixas do professor não ficam neste aparelho: baixamos antes de tocar.
      if (track.origin === "professor") {
        const result = await baixarFaixaDoProfessor(track);
        if (!result.ok) {
          window.alert(result.error);
          return;
        }
        markAvailable(track.id);
      }

      remountTransport(initialForTrack(track));
      setActiveItem({ kind: "track", id: track.id });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDownload = async (track) => {
    try {
      const result = await baixarFaixaDoProfessor(track);
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      markAvailable(track.id);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : String(err));
    }
  };

  const handleResendClick = (trackId) => {
    pendingResendIdRef.current = trackId;
    setResendError("");
    resendInputRef.current?.click();
  };

  const handleResendFile = async (event) => {
    const input = event.target;
    const file = input.files?.[0] ?? null;
    const trackId = pendingResendIdRef.current;

    input.value = "";
    pendingResendIdRef.current = null;

    if (!file || !trackId) return;

    const result = await onResendTrack(trackId, file);

    if (result && result.ok === false) {
      setResendError(result.error || "Não foi possível reenviar o arquivo.");
    }
  };

  const handleAdd = async (payload) => {
    const result = await onAddTrack(payload);

    if (result?.ok) {
      setShowForm(false);
      // A faixa recém-enviada vive em "Minhas faixas": mostramos a lista certa.
      setFilter("tracks");
    }

    return result;
  };

  const showGrooves = filter !== "tracks";
  const showTracks = filter !== "grooves";

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Biblioteca
      </Button>

      <PageHeader
        eyebrow="Prática com acompanhamento"
        title="Backing tracks"
        subtitle="Baterias prontas e suas faixas, com BPM e compasso no mesmo transporte."
      />

      <Metronome
        key={transportKey}
        initial={transportInitial}
        audioTracks={mergedTracks}
        onChange={handleTransportChange}
        backingSelectorDisabled={true}
      />

      <input
        ref={resendInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
        onChange={handleResendFile}
        tabIndex={-1}
        aria-label="Escolher arquivo de áudio para reenviar"
        className="sr-only"
      />

      {showForm && (
        <AudioTrackForm
          onSubmit={handleAdd}
          onCancel={() => setShowForm(false)}
          shareEnabled={isProfessor}
        />
      )}

      {resendError && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {resendError}
        </p>
      )}

      <section className="mt-6" aria-labelledby="library-title">
        <h2 id="library-title" className="text-sm font-bold text-slate-100">
          Biblioteca de acompanhamentos
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Toque em Usar para colocar a bateria ou a faixa no transporte acima.
          Baterias são amostras CC0 em 4/4; faixas do professor são baixadas
          sob demanda.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filtrar acompanhamentos"
            className="flex flex-wrap gap-1.5"
          >
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setFilter(entry.id)}
                aria-pressed={filter === entry.id}
                className={chipClasses(filter === entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            onClick={() => setShowForm(true)}
            aria-expanded={showForm}
            className="sm:ml-auto"
          >
            <Plus className="h-4 w-4" />
            Faixa
          </Button>
          <Button
            variant="secondary"
            onClick={handleUseNone}
            aria-label="Sem acompanhamento"
            className={classNames(
              "sm:ml-auto",
              activeItem.kind === "none"
                ? "border-amber-500 bg-amber-500/40 text-amber-100"
                : "border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-slate-200",
            )}
          >
            <Disc3 className="h-4 w-4" />
            Nenhum
          </Button>
        </div>

        <div className="mt-3 space-y-2.5">
          {showGrooves &&
            GROOVES.map((groove) => {
              const isActive =
                activeItem.kind === "groove" && activeItem.id === groove.id;

              return (
                <Card key={groove.id} padding="p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-300">
                      <ListMusic className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h3 className="min-w-0 truncate text-sm font-bold text-slate-100">
                          {groove.name}
                        </h3>
                        <Badge tone="slate">
                          {KIT_LABELS[groove.kit] ?? groove.kit}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {groove.description}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {groove.bpm.min}–{groove.bpm.max} BPM · padrão{" "}
                        {groove.bpm.default} · 4/4
                      </p>
                    </div>

                    <Button
                      variant="secondary"
                      onClick={() => handleUseGroove(groove)}
                      className={classNames(
                        "w-full sm:w-auto",
                        isActive
                          ? "border-amber-500 bg-amber-500/40 text-amber-100"
                          : "border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-slate-200",
                      )}
                    >
                      <Play className="h-4 w-4" />
                      {isActive ? "Em uso" : "Usar"}
                    </Button>
                  </div>
                </Card>
              );
            })}

          {showTracks &&
            mergedTracks.map((track) => {
              const isProfessorTrack = track.origin === "professor";
              const missing = missingIds.has(track.id);
              const isActive =
                activeItem.kind === "track" && activeItem.id === track.id;

              return (
                <Card key={track.id} padding="p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-300">
                      <Disc3 className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h3 className="min-w-0 truncate text-sm font-bold text-slate-100">
                          {track.name}
                        </h3>
                        {isProfessorTrack ? (
                          <Badge tone="blue">Do professor</Badge>
                        ) : track.shared ? (
                          <Badge tone="green">Compartilhada</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {track.originalBpm} BPM original ·{" "}
                        {track.timeSignature} ·{" "}
                        {formatSeconds(track.durationSec) ??
                          "duração não informada"}{" "}
                        ·{" "}
                        {track.mode === "follow"
                          ? "segue o metrônomo"
                          : "tempo original"}
                      </p>
                    </div>

                    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                      <Button
                        variant="secondary"
                        onClick={() => handleUseTrack(track)}
                        className={classNames(
                          "flex-1 sm:flex-none",
                          isActive
                            ? "border-amber-500 bg-amber-500/40 text-amber-100"
                            : "border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-slate-200",
                        )}
                      >
                        <Play className="h-4 w-4" />
                        {isActive ? "Em uso" : "Usar"}
                      </Button>

                      {isProfessorTrack && missing && (
                        <Button
                          variant="secondary"
                          onClick={() => handleDownload(track)}
                          className="flex-1 sm:flex-none"
                        >
                          <Upload className="h-4 w-4" />
                          Baixar
                        </Button>
                      )}

                      {!isProfessorTrack && missing && (
                        <Button
                          variant="secondary"
                          onClick={() => handleResendClick(track.id)}
                          className="flex-1 sm:flex-none"
                        >
                          <Upload className="h-4 w-4" />
                          Enviar novamente
                        </Button>
                      )}

                      {!isProfessorTrack && (
                        <Button
                          variant="ghost"
                          onClick={() => onRemoveTrack(track)}
                          className="text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remover
                        </Button>
                      )}
                    </div>
                  </div>

                  {missing && (
                    <p
                      role="status"
                      className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      {isProfessorTrack
                        ? "O áudio desta faixa ainda não está neste aparelho: ele é baixado ao usar ou pelo botão Baixar."
                        : "O áudio desta faixa não está neste aparelho. Envie o arquivo novamente."}
                    </p>
                  )}
                </Card>
              );
            })}

          {filter === "tracks" && mergedTracks.length === 0 && (
            <EmptyState
              icon={Disc3}
              title="Nenhuma faixa enviada"
              description="Envie um MP3, M4A, WAV, OGG, AAC ou FLAC. O áudio fica neste aparelho e não entra no backup JSON."
              action={
                <Button onClick={() => setShowForm(true)}>
                  <Upload className="h-4 w-4" />
                  Enviar faixa
                </Button>
              }
            />
          )}
        </div>
      </section>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-600">
        Baterias: Swirly Drums e Virtuosity Drums (CC0).
      </p>
    </div>
  );
}
