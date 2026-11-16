/**
 * Tela de detalhe de uma peça do repertório (F2-03 e F2-04).
 *
 * Mostra os metadados, a notação em texto (quando existe), o link legal para
 * obras protegidas, o estágio de estudo e as anotações.
 *
 * O anexo local (PDF ou foto) fica no IndexedDB deste aparelho. A peça guarda
 * só os metadados do arquivo: nome, tipo e tamanho. O backup JSON não carrega
 * o conteúdo do anexo.
 */

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Music,
  Play,
  Save,
  Trash2,
  Upload,
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import {
  LEVELS,
  PIECE_SOURCES,
  PIECE_STAGES,
} from "../domain.js";
import {
  deleteAttachment,
  isAttachmentStorageAvailable,
  loadAttachment,
  saveAttachment,
} from "../lib/attachments.js";
import { parseSmf } from "../lib/midiFile.js";
import { midiToPattern } from "../lib/midiToPattern.js";
import { formatSeconds, getPieceSeconds } from "../lib/stats.js";

const LEVEL_LABELS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level.label]),
);

const STAGE_LABELS = Object.fromEntries(
  PIECE_STAGES.map((stage) => [stage.id, stage.label]),
);

const SOURCE_LABELS = Object.fromEntries(
  PIECE_SOURCES.map((source) => [source.id, source.label]),
);

const SOURCE_TONES = {
  "public-domain": "green",
  link: "blue",
  "user-file": "amber",
};

/** Mostra o tamanho do arquivo de um jeito fácil de ler. */
function formatFileSize(bytes) {
  const size = Number(bytes);

  if (!Number.isFinite(size) || size <= 0) return "";

  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  }

  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function attachmentTypeLabel(type, name = "") {
  const ext = String(name).toLowerCase();

  if (ext.endsWith(".mid") || ext.endsWith(".midi")) return "MIDI";

  return String(type).startsWith("image/") ? "Imagem" : "PDF";
}

function isMidiName(name = "") {
  const ext = String(name).toLowerCase();

  return ext.endsWith(".mid") || ext.endsWith(".midi");
}

export function PieceDetailScreen({
  piece,
  sessions = [],
  requestConfirm,
  onBack,
  onUpdate,
  onDelete,
  onOpenPattern,
  onOpenPatternDraft,
}) {
  const [stage, setStage] = useState(piece.stage);
  const [notes, setNotes] = useState(piece.notes);

  const practiceSeconds = getPieceSeconds(sessions, piece.id);

  const fileInputRef = useRef(null);
  const attachmentUrlRef = useRef("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [openingAttachment, setOpeningAttachment] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");

  const storageAvailable = isAttachmentStorageAvailable();
  const isMidiAttachment = piece.attachment && isMidiName(piece.attachment.name);

  const dirty = stage !== piece.stage || notes !== piece.notes;

  /**
   * Libera a URL temporária do arquivo.
   *
   * `URL.createObjectURL` mantém o arquivo na memória até ser revogado. Sem
   * isso, abrir vários anexos seguraria todos eles na memória da página.
   */
  const clearAttachmentUrl = () => {
    if (attachmentUrlRef.current) {
      URL.revokeObjectURL(attachmentUrlRef.current);
      attachmentUrlRef.current = "";
    }
    setAttachmentUrl("");
  };

  useEffect(() => {
    // Ao sair da tela, descarta a URL temporária que ainda estiver aberta.
    return () => {
      if (attachmentUrlRef.current) {
        URL.revokeObjectURL(attachmentUrlRef.current);
        attachmentUrlRef.current = "";
      }
    };
  }, []);

  const handleSave = () => {
    onUpdate(piece.id, { stage, notes });
  };

  const handleChooseAttachment = async (event) => {
    const input = event.target;
    const file = input.files?.[0];

    // Limpa o input para permitir escolher o mesmo arquivo de novo depois.
    input.value = "";

    if (!file) return;

    setAttachmentError("");
    setAttachmentBusy(true);
    clearAttachmentUrl();

    // Ao trocar o arquivo, reaproveitamos o id: o registro antigo é
    // sobrescrito em vez de deixar um arquivo órfão no IndexedDB.
    const result = await saveAttachment(file, {
      id: piece.attachment?.id,
    });

    setAttachmentBusy(false);

    if (!result.ok) {
      setAttachmentError(result.error);
      return;
    }

    onUpdate(piece.id, { attachment: result.attachment });
  };

  const handleOpenAttachment = async () => {
    if (!piece.attachment) return;

    setAttachmentError("");
    setOpeningAttachment(true);
    clearAttachmentUrl();

    const result = await loadAttachment(piece.attachment.id);

    setOpeningAttachment(false);

    if (!result.ok) {
      setAttachmentError(result.error);
      return;
    }

    const url = URL.createObjectURL(result.blob);
    attachmentUrlRef.current = url;
    setAttachmentUrl(url);
  };

  /**
   * Baixa o arquivo para o aparelho.
   *
   * Como o backup JSON não inclui o conteúdo, o download é o caminho para o
   * aluno guardar a partitura fora do navegador. Funciona para PDF e imagem.
   */
  const handleDownloadAttachment = async () => {
    if (!piece.attachment) return;

    setAttachmentError("");
    setOpeningAttachment(true);

    const result = await loadAttachment(piece.attachment.id);

    setOpeningAttachment(false);

    if (!result.ok) {
      setAttachmentError(result.error);
      return;
    }

    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = piece.attachment.name || "partitura";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  /**
   * Toca a partitura MIDI anexada: lê o arquivo, converte em Pattern e abre
   * a tela de partitura. Erros são mostrados no cartão do anexo — nunca
   * manda para uma tela quebrada.
   */
  const handlePlayMidi = async () => {
    if (!piece.attachment || !onOpenPatternDraft) return;

    setAttachmentError("");
    setOpeningAttachment(true);

    const result = await loadAttachment(piece.attachment.id);

    if (!result.ok) {
      setOpeningAttachment(false);
      setAttachmentError(result.error);
      return;
    }

    try {
      const parsed = parseSmf(new Uint8Array(await result.blob.arrayBuffer()));
      const pattern = midiToPattern(parsed, { title: piece.title });

      setOpeningAttachment(false);
      onOpenPatternDraft(pattern);
    } catch (err) {
      setOpeningAttachment(false);
      setAttachmentError(
        err instanceof Error ? err.message : "Não consegui abrir o MIDI.",
      );
    }
  };

  const handleRemoveAttachment = async () => {
    if (!piece.attachment) return;

    const confirmed = await requestConfirm({
      title: "Remover o arquivo anexado?",
      description:
        "O arquivo sai deste aparelho. A peça, o estágio e as anotações continuam salvos.",
      confirmLabel: "Remover arquivo",
      cancelLabel: "Cancelar",
      tone: "danger",
    });

    if (!confirmed) return;

    setAttachmentError("");
    setAttachmentBusy(true);
    clearAttachmentUrl();

    const result = storageAvailable
      ? await deleteAttachment(piece.attachment.id)
      : { ok: true };

    setAttachmentBusy(false);

    if (!result.ok) {
      setAttachmentError("Não foi possível remover o arquivo deste navegador.");
      return;
    }

    onUpdate(piece.id, { attachment: null });
  };

  const handleDelete = async () => {
    const confirmed = await requestConfirm({
      title: `Excluir "${piece.title}" do repertório?`,
      description:
        "A peça sai da sua lista. As rotinas e sessões antigas continuam legíveis, com o nome gravado.",
      confirmLabel: "Excluir peça",
      cancelLabel: "Cancelar",
      tone: "danger",
    });

    if (confirmed) onDelete(piece);
  };

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Meu repertório
      </Button>

      <PageHeader
        eyebrow="Repertório"
        title={piece.title}
        subtitle={piece.composer || "Compositor não informado"}
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Badge tone="amber">
          {STAGE_LABELS[piece.stage] ?? piece.stage}
        </Badge>
        {piece.level ? (
          <Badge tone="blue">
            {LEVEL_LABELS[piece.level] ?? piece.level}
          </Badge>
        ) : null}
        {piece.key ? <Badge>{piece.key}</Badge> : null}
        {piece.timeSignature ? <Badge>{piece.timeSignature}</Badge> : null}
        {piece.bpm ? <Badge>{piece.bpm} BPM</Badge> : null}
        {practiceSeconds > 0 ? (
          <Badge tone="green">
            Tempo nesta peça: {formatSeconds(practiceSeconds)}
          </Badge>
        ) : null}
        <Badge tone={SOURCE_TONES[piece.source] ?? "slate"}>
          {SOURCE_LABELS[piece.source] ?? piece.source}
        </Badge>
      </div>

      {piece.description ? (
        <Card className="mb-4">
          <p className="text-sm leading-relaxed text-slate-300">
            {piece.description}
          </p>
        </Card>
      ) : null}

      {/* O botão só aparece quando a peça carrega o id de uma partitura do
          catálogo (ex.: peça adicionada a partir da trilha). Sem `patternId`
          não há o que abrir; se o id não existir, `onOpenPattern` não faz
          nada. */}
      {piece.patternId && onOpenPattern ? (
        <Button
          variant="secondary"
          className="mb-4 w-full"
          onClick={() => onOpenPattern(piece.patternId)}
        >
          <Music className="h-4 w-4" />
          Ver partitura tocável
        </Button>
      ) : null}

      {piece.notation ? (
        <Card className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Notação em texto
          </p>
          <pre className="mt-2 whitespace-pre-wrap font-mono text-sm leading-relaxed text-slate-200">
            {piece.notation}
          </pre>
        </Card>
      ) : null}

      {piece.externalUrl ? (
        <Card className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Onde encontrar
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Esta obra é protegida por direitos autorais. O 12 Notas não embute a
            partitura; use uma fonte legal.
          </p>
          <a
            href={piece.externalUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/20"
          >
            <ExternalLink className="h-4 w-4" />
            {piece.externalLabel || "Abrir fonte"}
          </a>
        </Card>
      ) : null}

      {piece.license ? (
        <p className="mb-4 text-[11px] text-slate-500">
          Licença: {piece.license}
        </p>
      ) : null}

      <Card className="mb-4">
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Estágio de estudo
          </span>
          <select
            value={stage}
            onChange={(event) => setStage(event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
          >
            {PIECE_STAGES.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-3 block">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Anotações
          </span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={4}
            placeholder="Ex.: trabalhar a mão esquerda no compasso 8."
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-600"
          />
        </label>

        <Button
          className="mt-3 w-full"
          onClick={handleSave}
          disabled={!dirty}
        >
          <Save className="h-4 w-4" />
          Salvar alterações
        </Button>
      </Card>

      <Card className="mt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <FileText className="h-4 w-4 shrink-0 text-slate-500" />
              Partitura ou foto
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              PDF ou imagem de até 10 MB. O arquivo fica só neste aparelho e
              não entra no backup JSON.
            </p>
          </div>

          {piece.attachment ? (
            <Badge tone="green">Anexado</Badge>
          ) : null}
        </div>

        {!storageAvailable ? (
          <>
            <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
              Este navegador não permite guardar arquivos. Você ainda pode usar a
              peça, as anotações e o metrônomo normalmente.
            </p>

            {piece.attachment ? (
              <Button
                variant="danger"
                className="mt-3"
                onClick={handleRemoveAttachment}
                disabled={attachmentBusy}
              >
                <Trash2 className="h-4 w-4" />
                Remover referência
              </Button>
            ) : null}
          </>
        ) : piece.attachment ? (
          <>
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-slate-200">
                {piece.attachment.name}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {attachmentTypeLabel(piece.attachment.type, piece.attachment.name)}
                {formatFileSize(piece.attachment.size)
                  ? ` · ${formatFileSize(piece.attachment.size)}`
                  : ""}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {isMidiAttachment ? (
                <Button
                  onClick={handlePlayMidi}
                  disabled={attachmentBusy || openingAttachment}
                >
                  <Play className="h-4 w-4" />
                  {openingAttachment ? "Abrindo…" : "Tocar esta partitura"}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={handleOpenAttachment}
                  disabled={attachmentBusy || openingAttachment}
                >
                  <Eye className="h-4 w-4" />
                  {openingAttachment
                    ? "Abrindo…"
                    : attachmentUrl
                      ? "Recarregar"
                      : "Ver arquivo"}
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={handleDownloadAttachment}
                disabled={attachmentBusy || openingAttachment}
              >
                <Download className="h-4 w-4" />
                Baixar arquivo
              </Button>
              <Button
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={attachmentBusy}
              >
                <Upload className="h-4 w-4" />
                {attachmentBusy ? "Guardando…" : "Trocar"}
              </Button>
              <Button
                variant="danger"
                onClick={handleRemoveAttachment}
                disabled={attachmentBusy}
              >
                <Trash2 className="h-4 w-4" />
                Remover
              </Button>
            </div>

            {attachmentUrl && !isMidiAttachment ? (
              <div className="mt-3">
                {String(piece.attachment.type).startsWith("image/") ? (
                  <img
                    src={attachmentUrl}
                    alt={`Partitura anexada: ${piece.attachment.name}`}
                    className="max-h-[70vh] w-full rounded-xl border border-slate-800 bg-slate-950 object-contain"
                  />
                ) : (
                  <>
                    <iframe
                      src={attachmentUrl}
                      title={`Partitura anexada: ${piece.attachment.name}`}
                      className="h-[70vh] w-full rounded-xl border border-slate-800 bg-white"
                    />
                    <a
                      href={attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sky-300 hover:text-sky-200"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Abrir em nova aba
                    </a>
                  </>
                )}
              </div>
            ) : null}
          </>
        ) : (
          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => fileInputRef.current?.click()}
            disabled={attachmentBusy}
          >
            <Upload className="h-4 w-4" />
            {attachmentBusy ? "Guardando…" : "Escolher arquivo"}
          </Button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/*"
          className="sr-only"
          aria-label="Escolher partitura ou foto"
          onChange={handleChooseAttachment}
        />

        {attachmentError ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-200"
          >
            {attachmentError}
          </p>
        ) : null}
      </Card>

      <Button
        variant="danger"
        className="mt-6 w-full"
        onClick={handleDelete}
      >
        <Trash2 className="h-4 w-4" />
        Excluir peça
      </Button>
    </div>
  );
}
