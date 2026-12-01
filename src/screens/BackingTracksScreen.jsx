/**
 * Tela "Backing tracks" (F3).
 *
 * Reúne o transporte (metrônomo com bateria ou faixa) e a biblioteca: os seis
 * grooves prontos e as faixas enviadas pelo aluno. O áudio das faixas fica
 * neste aparelho; a tela avisa quando um arquivo não está mais disponível.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Disc3,
  ListMusic,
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
import { formatSeconds } from "../lib/stats.js";

const KIT_LABELS = {
  brush: "Escovas",
  stick: "Baquetas",
};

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
  const [showForm, setShowForm] = useState(false);
  const [missingIds, setMissingIds] = useState(() => new Set());
  const [resendError, setResendError] = useState("");
  const resendInputRef = useRef(null);
  const pendingResendIdRef = useRef(null);

  /**
   * Confere quais faixas ainda têm Blob neste aparelho.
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

  const remountTransport = (initial) => {
    setTransportInitial(initial);
    setTransportKey((previous) => previous + 1);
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
    }

    return result;
  };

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
        action={
          <Button onClick={() => setShowForm((previous) => !previous)}>
            <Plus className="h-4 w-4" />
            Faixa
          </Button>
        }
      />

      <Metronome
        key={transportKey}
        initial={transportInitial}
        audioTracks={mergedTracks}
        onChange={() => {}}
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
        <AudioTrackForm onSubmit={handleAdd} onCancel={() => setShowForm(false)} shareEnabled={isProfessor} />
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

      <section className="mt-6" aria-labelledby="grooves-title">
        <div className="flex items-center gap-2">
          <ListMusic className="h-4 w-4 text-amber-300" />
          <h2 id="grooves-title" className="text-sm font-bold text-slate-100">
            Baterias prontas
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Amostras CC0 sequenciadas ao vivo: acelerar ou desacelerar não muda o
          tom. Todas as baterias são em 4/4.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {GROOVES.map((groove) => (
            <Card key={groove.id} className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-100">{groove.name}</h3>
                <Badge tone="slate">{KIT_LABELS[groove.kit] ?? groove.kit}</Badge>
              </div>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-400">
                {groove.description}
              </p>
              <p className="mt-2 font-mono text-[11px] text-slate-500">
                {groove.bpm.min}–{groove.bpm.max} BPM · padrão{" "}
                {groove.bpm.default}
              </p>
              <Button
                variant="secondary"
                className="mt-3 w-full"
                onClick={() => remountTransport(initialForGroove(groove))}
              >
                <ListMusic className="h-4 w-4" />
                Ouvir
              </Button>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="my-tracks-title">
        <div className="flex items-center gap-2">
          <Disc3 className="h-4 w-4 text-amber-300" />
          <h2 id="my-tracks-title" className="text-sm font-bold text-slate-100">
            Minhas faixas
          </h2>
        </div>

        {mergedTracks.length === 0 ? (
          <div className="mt-3">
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
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            {mergedTracks.map((track) => {
              const missing = missingIds.has(track.id);

              return (
                <Card key={track.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="min-w-0 flex-1 truncate text-sm font-bold text-slate-100">
                      {track.name}
                    </h3>
                    {track.origin === "professor" ? (
                      <Badge tone="blue">Do professor</Badge>
                    ) : track.shared ? (
                      <Badge tone="green">Compartilhada</Badge>
                    ) : null}
                    <Badge tone="slate">{track.originalBpm} BPM original</Badge>
                    <Badge tone="blue">{track.timeSignature}</Badge>
                  </div>

                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatSeconds(track.durationSec) ?? "Duração não informada"} ·{" "}
                    {track.mode === "follow"
                      ? "segue o metrônomo"
                      : "tempo original"}
                  </p>

                  {missing && track.origin !== "professor" && (
                    <p
                      role="status"
                      className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      O áudio desta faixa não está neste aparelho. Envie o
                      arquivo novamente.
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={async () => {
                        try {
                          if (track.origin === "professor") {
                            const result = await baixarFaixaDoProfessor(track);
                            if (!result.ok) {
                              window.alert(result.error);
                              return;
                            }
                            setMissingIds((prev) => {
                              const next = new Set(prev);
                              next.delete(track.id);
                              return next;
                            });
                          }
                          remountTransport(initialForTrack(track));
                        } catch (err) {
                          window.alert(err instanceof Error ? err.message : String(err));
                        }
                      }}
                    >
                      <Disc3 className="h-4 w-4" />
                      Usar esta faixa
                    </Button>

                    {track.origin === "professor" && missing && (
                      <Button
                        variant="secondary"
                        onClick={async () => {
                          const result = await baixarFaixaDoProfessor(track);
                          if (result.ok) {
                            setMissingIds((prev) => {
                              const next = new Set(prev);
                              next.delete(track.id);
                              return next;
                            });
                          }
                        }}
                      >
                        <Upload className="h-4 w-4" />
                        Baixar
                      </Button>
                    )}

                    {track.origin !== "professor" && missing && (
                      <Button
                        variant="secondary"
                        onClick={() => handleResendClick(track.id)}
                      >
                        <Upload className="h-4 w-4" />
                        Enviar novamente
                      </Button>
                    )}

                    {track.origin !== "professor" && (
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
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-600">
        Baterias: Swirly Drums e Virtuosity Drums (CC0).
      </p>
    </div>
  );
}
