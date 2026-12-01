/**
 * Formulário de envio de uma faixa de áudio (F3).
 *
 * O arquivo de som fica no IndexedDB deste aparelho. O formulário só coleta o
 * que a interface precisa: nome, BPM original, compasso e como a faixa deve
 * acompanhar o metrônomo.
 */

import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Music, Upload } from "lucide-react";

import { Button, Card } from "./ui.jsx";
import {
  validateAudioFile,
  validateAudioMetadata,
} from "../lib/audioTracks.js";

const TIME_SIGNATURE_OPTIONS = ["2/4", "3/4", "4/4"];

function formatSize(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return "";

  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export function AudioTrackForm({ onSubmit, onCancel, shareEnabled = false, defaultShare = false }) {
  const fieldId = useId();
  const audioRef = useRef(null);
  const urlRef = useRef("");

  const [file, setFile] = useState(null);
  const [name, setName] = useState("");
  const [originalBpm, setOriginalBpm] = useState("100");
  const [timeSignature, setTimeSignature] = useState("4/4");
  const [mode, setMode] = useState("original");
  const [share, setShare] = useState(defaultShare);
  const [durationSec, setDurationSec] = useState(0);
  const [fileError, setFileError] = useState("");
  const [nameError, setNameError] = useState("");
  const [bpmError, setBpmError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const revokeUrl = () => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
  };

  useEffect(() => {
    return () => {
      revokeUrl();
      audioRef.current = null;
    };
  }, []);

  const handleChooseFile = (event) => {
    const input = event.target;
    const chosen = input.files?.[0] ?? null;

    // Limpa o input para permitir escolher o mesmo arquivo de novo.
    input.value = "";

    revokeUrl();
    setFileError("");
    setFormError("");
    setFile(chosen);
    setDurationSec(0);

    if (!chosen) return;

    const validation = validateAudioFile(chosen);
    if (!validation.ok) {
      setFileError(validation.error);
      setFile(null);
      return;
    }

    if (!name.trim()) {
      const baseName = chosen.name.replace(/\.[^.]+$/, "").trim();
      if (baseName) setName(baseName.slice(0, 80));
    }

    const audio = new Audio();
    const url = URL.createObjectURL(chosen);
    urlRef.current = url;
    audio.src = url;

    audio.onloadedmetadata = () => {
      const value = Number(audio.duration);
      setDurationSec(Number.isFinite(value) && value > 0 ? Math.round(value) : 0);
      revokeUrl();
    };

    audio.onerror = () => {
      // Sem metadata, a faixa ainda pode ser enviada; a duração fica 0.
      setDurationSec(0);
      revokeUrl();
    };

    audioRef.current = audio;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const fileCheck = file
      ? validateAudioFile(file)
      : { ok: false, error: "Escolha um arquivo de áudio." };
    const metadataCheck = validateAudioMetadata({ name, originalBpm });

    setFileError(fileCheck.ok ? "" : fileCheck.error);

    if (!metadataCheck.ok) {
      const isName = !String(name).trim() || String(name).trim().length > 80;
      setNameError(isName ? metadataCheck.error : "");
      setBpmError(isName ? "" : metadataCheck.error);
    } else {
      setNameError("");
      setBpmError("");
    }

    if (!fileCheck.ok || !metadataCheck.ok) return;

    setBusy(true);

    try {
      const result = await onSubmit({
        file,
        name: name.trim(),
        originalBpm: Number(originalBpm),
        timeSignature,
        mode,
        durationSec,
        share: shareEnabled ? share : false,
      });

      if (result && result.ok === false) {
        setFormError(result.error || "Não foi possível salvar a faixa.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mt-3">
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center gap-2">
          <Music className="h-4 w-4 text-amber-300" />
          <h2 className="text-sm font-bold text-slate-100">Enviar faixa</h2>
        </div>

        <div className="mt-3">
          <label
            htmlFor={`${fieldId}-file`}
            className="text-[10px] font-bold uppercase tracking-wider text-slate-500"
          >
            Arquivo de áudio
          </label>
          <input
            id={`${fieldId}-file`}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
            onChange={handleChooseFile}
            aria-describedby={`${fieldId}-file-help${
              fileError ? ` ${fieldId}-file-error` : ""
            }`}
            aria-invalid={fileError ? "true" : undefined}
            className="mt-1.5 block min-h-11 w-full cursor-pointer rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-200"
          />
          <p id={`${fieldId}-file-help`} className="mt-1 text-[11px] text-slate-500">
            {file
              ? `${file.name} · ${formatSize(file.size)}`
              : "MP3, M4A, WAV, OGG, AAC ou FLAC, até 25 MB."}
          </p>
          {fileError && (
            <p
              id={`${fieldId}-file-error`}
              role="alert"
              className="mt-1 flex items-start gap-1.5 text-[11px] font-medium text-red-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {fileError}
            </p>
          )}
        </div>

        <div className="mt-3">
          <label
            htmlFor={`${fieldId}-name`}
            className="text-[10px] font-bold uppercase tracking-wider text-slate-500"
          >
            Nome da faixa
          </label>
          <input
            id={`${fieldId}-name`}
            type="text"
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            aria-describedby={`${fieldId}-name-error`}
            aria-invalid={nameError ? "true" : undefined}
            placeholder="Ex.: Playback do ensaio"
            className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 placeholder:text-slate-600"
          />
          {nameError && (
            <p
              id={`${fieldId}-name-error`}
              role="alert"
              className="mt-1 text-[11px] font-medium text-red-300"
            >
              {nameError}
            </p>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${fieldId}-bpm`}
              className="text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              BPM original
            </label>
            <input
              id={`${fieldId}-bpm`}
              type="number"
              inputMode="numeric"
              min={40}
              max={220}
              step={1}
              value={originalBpm}
              onChange={(event) => setOriginalBpm(event.target.value)}
              aria-describedby={`${fieldId}-bpm-error`}
              aria-invalid={bpmError ? "true" : undefined}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100"
            />
            {bpmError && (
              <p
                id={`${fieldId}-bpm-error`}
                role="alert"
                className="mt-1 text-[11px] font-medium text-red-300"
              >
                {bpmError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${fieldId}-signature`}
              className="text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              Compasso
            </label>
            <select
              id={`${fieldId}-signature`}
              value={timeSignature}
              onChange={(event) => setTimeSignature(event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100"
            >
              {TIME_SIGNATURE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="mt-3">
          <legend className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Como tocar
          </legend>
          <div className="mt-1.5 grid grid-cols-1 gap-1.5">
            {[
              {
                id: "original",
                label: "Tempo original",
                hint: "A faixa mantém o andamento da gravação.",
              },
              {
                id: "follow",
                label: "Seguir o metrônomo",
                hint: "A faixa acelera e desacelera com o BPM, com o tom preservado.",
              },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={mode === option.id}
                onClick={() => setMode(option.id)}
                className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  mode === option.id
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-slate-800 bg-slate-900/40 text-slate-300 hover:bg-slate-800/60"
                }`}
              >
                <span className="block">{option.label}</span>
                <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                  {option.hint}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        {shareEnabled && (
          <label className="mt-3 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={share}
              onChange={(e) => setShare(e.target.checked)}
            />
            Compartilhar com a escola
          </label>
        )}

        <p className="mt-3 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
          O áudio fica neste aparelho e não entra no backup.
        </p>

        {formError && (
          <p
            role="alert"
            className="mt-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] font-medium text-red-200"
          >
            {formError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            <Upload className="h-4 w-4" />
            {busy ? "Salvando…" : "Salvar faixa"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={busy}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </Card>
  );
}
