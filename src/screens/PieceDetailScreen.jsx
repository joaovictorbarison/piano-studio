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

import { useCallback, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Music,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import {
  LEVELS,
  PIECE_SOURCES,
  PIECE_STAGES,
  pieceAttachments,
} from "../domain.js";
import {
  attachmentTypeLabel,
  deleteAttachment,
  formatAttachmentSize,
  isAttachmentStorageAvailable,
  isMidiAttachmentName,
  isReadableAttachment,
  loadAttachment,
  saveAttachment,
} from "../lib/attachments.js";
import { ScoreViewer } from "../components/ScoreViewer.jsx";
import { ReferenceVideos } from "../components/ReferenceVideos.jsx";
import { curationForPiece, loadCurationFile } from "../lib/curation.js";
import { getEruditeScore } from "../data/eruditeScores.js";
import { getCatalogPlayback } from "../lib/catalogPlayability.js";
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

export function PieceDetailScreen({
  piece,
  sessions = [],
  requestConfirm,
  onBack,
  onUpdate,
  onDelete,
  onOpenPattern,
  onOpenPatternDraft,
  isInRepertorio = false,
  onAddToRepertorio,
  onRemoveFromRepertorio,
  curation = null,
}) {
  const [stage, setStage] = useState(piece.stage);
  const [notes, setNotes] = useState(piece.notes);

  const practiceSeconds = getPieceSeconds(sessions, piece.id);
  const merged = curationForPiece(piece, curation);
  const videoRefs = merged.videos;
  const eruditeScore = getEruditeScore(piece.catalogId);
  const pdfPlayback = getCatalogPlayback(piece);
  const isPdfPlayback = pdfPlayback?.kind === "pdf";

  const [pdfOpen, setPdfOpen] = useState(false);

  const fileInputRef = useRef(null);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [openingAttachment, setOpeningAttachment] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");

  const storageAvailable = isAttachmentStorageAvailable();
  const attachments = pieceAttachments(piece);
  const hasAttachments = attachments.length > 0;

  const loadTeacherFile = useCallback(
    (id) => loadCurationFile(merged.attachments.find((a) => a.id === id)),
    [merged.attachments],
  );

  const loadPieceFile = (attachment) =>
    attachment?.path ? loadCurationFile(attachment) : loadAttachment(attachment.id);
  const readableAttachments = attachments.filter(isReadableAttachment);
  const midiAttachment = attachments.find((attachment) =>
    isMidiAttachmentName(attachment.name),
  );

  const dirty = stage !== piece.stage || notes !== piece.notes;

  const handleSave = () => {
    onUpdate(piece.id, { stage, notes });
  };

  const handleChooseAttachment = async (event) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);

    // Limpa o input para permitir escolher os mesmos arquivos de novo depois.
    input.value = "";

    if (files.length === 0) return;

    setAttachmentError("");
    setAttachmentBusy(true);

    const results = await Promise.all(
      files.map((file) => saveAttachment(file)),
    );

    setAttachmentBusy(false);

    const saved = results
      .filter((result) => result.ok)
      .map((result) => result.attachment);
    const failed = files.length - saved.length;

    if (saved.length === 0) {
      setAttachmentError(results[0]?.error || "Não foi possível guardar os arquivos.");
      return;
    }

    const attachments = [...pieceAttachments(piece), ...saved];
    onUpdate(piece.id, {
      attachments,
      attachment: attachments[attachments.length - 1] ?? null,
    });

    if (failed > 0) {
      setAttachmentError(
        `${saved.length} arquivo(s) salvo(s); ${failed} não pôde(ceram) ser salvo(s).`,
      );
    }
  };

  /**
   * Baixa o arquivo para o aparelho.
   *
   * Como o backup JSON não inclui o conteúdo, o download é o caminho para o
   * aluno guardar a partitura fora do navegador. Funciona para PDF e imagem.
   */
  const handleDownloadAttachment = async (attachment) => {
    if (!attachment) return;

    setAttachmentError("");
    setOpeningAttachment(true);

    const result = await loadPieceFile(attachment);

    setOpeningAttachment(false);

    if (!result.ok) {
      setAttachmentError(result.error);
      return;
    }

    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = attachment.name || "partitura";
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
  const handlePlayMidi = async (attachment = midiAttachment) => {
    if (!attachment || !onOpenPatternDraft) return;

    setAttachmentError("");
    setOpeningAttachment(true);

    const result = await loadPieceFile(attachment);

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

  /**
   * Toca a partitura erudita embutida no app: baixa o MIDI de `public/scores/`,
   * converte em Pattern com os metadados da peça e abre a tela de partitura.
   * Erros aparecem no cartão do anexo — nunca manda para uma tela quebrada.
   */
  const handlePlayEruditeScore = async () => {
    if (!eruditeScore || !onOpenPatternDraft) return;

    setAttachmentError("");
    setOpeningAttachment(true);

    try {
      const response = await fetch(eruditeScore.src);

      if (!response.ok) {
        throw new Error("Não consegui baixar a partitura.");
      }

      const parsed = parseSmf(new Uint8Array(await response.arrayBuffer()));
      const pattern = midiToPattern(parsed, {
        title: piece.title,
        ...eruditeScore,
      });

      setOpeningAttachment(false);
      onOpenPatternDraft(pattern);
    } catch (err) {
      setOpeningAttachment(false);
      setAttachmentError(
        err instanceof Error ? err.message : "Não consegui abrir a partitura.",
      );
    }
  };

  const handleRemoveReference = () => {
    // Sem IndexedDB não dá para saber quais arquivos ainda existem; o que
    // o aluno pediu é apagar as referências dos anexos desta peça.
    onUpdate(piece.id, { attachments: [], attachment: null });
  };

  const handleRemoveAttachment = async (attachment) => {
    const confirmed = await requestConfirm({
      title: `Remover "${attachment.name}"?`,
      description:
        "O arquivo sai deste aparelho. A peça, o estágio e as anotações continuam salvos.",
      confirmLabel: "Remover arquivo",
      cancelLabel: "Cancelar",
      tone: "danger",
    });

    if (!confirmed) return;

    setAttachmentError("");
    setAttachmentBusy(true);

    const result = storageAvailable
      ? await deleteAttachment(attachment.id)
      : { ok: true };

    setAttachmentBusy(false);

    if (!result.ok) {
      setAttachmentError("Não foi possível remover o arquivo deste navegador.");
      return;
    }

    const remaining = attachments.filter((item) => item.id !== attachment.id);
    onUpdate(piece.id, {
      attachments: remaining,
      attachment: remaining[remaining.length - 1] ?? null,
    });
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

      {/* Adicionar/remover do "Meu repertório". Abrir NÃO adiciona sozinho. */}
      <div className="mb-4">
        {isInRepertorio ? (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => onRemoveFromRepertorio?.(piece)}
          >
            <Trash2 className="h-4 w-4" />
            Remover do meu repertório
          </Button>
        ) : (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => onAddToRepertorio?.(piece)}
          >
            <Plus className="h-4 w-4" />
            Adicionar ao meu repertório
          </Button>
        )}
      </div>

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

      {eruditeScore ? (
        <p className="mb-4 text-[11px] text-slate-500">
          Partitura: {eruditeScore.credit} ·{" "}
          <a
            href={eruditeScore.licenseUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
          >
            {eruditeScore.license}
          </a>
          {" · "}
          <a
            href={eruditeScore.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
          >
            Ver fonte
          </a>
        </p>
      ) : null}

      {merged.description ? (
        <Card className="mb-4">
          <div className="mb-2 flex items-center gap-2">
            {merged.descriptionFromTeacher ? (
              <Badge tone="blue">Do seu professor</Badge>
            ) : null}
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            {merged.description}
          </p>
        </Card>
      ) : null}

      {videoRefs.length > 0 ? (
        <ReferenceVideos
          videos={videoRefs}
          origin={merged.videosFromTeacher ? "Do seu professor" : null}
        />
      ) : null}

      {/* A partitura embutida da peça tem prioridade: baixa o MIDI do app e
          abre a tela de estudo. Sem ela, cai no botão antigo de `patternId`
          (ex.: peça adicionada a partir da trilha). Sem nenhum dos dois, não
          há o que abrir. */}
      {eruditeScore && onOpenPatternDraft ? (
        <Button
          variant="secondary"
          className="mb-4 w-full"
          onClick={handlePlayEruditeScore}
          disabled={openingAttachment}
        >
          <Music className="h-4 w-4" />
          {openingAttachment ? "Abrindo partitura…" : "Tocar"}
        </Button>
      ) : piece.patternId && onOpenPattern ? (
        <Button
          variant="secondary"
          className="mb-4 w-full"
          onClick={() => onOpenPattern(piece.patternId)}
        >
          <Music className="h-4 w-4" />
          Tocar
        </Button>
      ) : null}

      {isPdfPlayback && (
        <>
          <Button
            variant="secondary"
            className="mb-4 w-full"
            onClick={() => setPdfOpen(true)}
          >
            <FileText className="h-4 w-4" />
            Ver partitura (PDF)
          </Button>
          {pdfOpen && (
            <Card className="mb-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-medium">
                  Partitura original — {piece.title}
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPdfOpen(false)}
                >
                  Fechar
                </Button>
              </div>
              <ScoreViewer
                pdfUrl={pdfPlayback.src}
                title={piece.title}
                heightClassName="h-[70vh]"
              />
              <p className="mt-2 text-[10px] text-slate-500">
                {pdfPlayback.credit}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Licença: {pdfPlayback.license}
              </p>
              {pdfPlayback.sourceUrl ? (
                <a
                  href={pdfPlayback.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs text-sky-500 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  Ver fonte
                </a>
              ) : null}
            </Card>
          )}
        </>
      )}

      {piece.externalUrl && !isPdfPlayback ? (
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

      {merged.attachments.length > 0 ? (
        <Card className="mt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                Partituras do professor
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Arquivos enviados pelo seu professor.
              </p>
            </div>
            <Badge tone="blue">Do seu professor</Badge>
          </div>

          <ul className="mt-3 space-y-2">
            {merged.attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-200">
                    {attachment.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {attachmentTypeLabel(attachment)}
                    {formatAttachmentSize(attachment.size)
                      ? ` · ${formatAttachmentSize(attachment.size)}`
                      : ""}
                  </p>
                </div>
                <Button
                  variant="subtle"
                  className="min-h-9 px-2"
                  onClick={() => handleDownloadAttachment(attachment)}
                  disabled={openingAttachment}
                  aria-label={`Baixar ${attachment.name}`}
                >
                  <Download className="h-4 w-4" />
                </Button>
                {isMidiAttachmentName(attachment.name) ? (
                  <Button
                    variant="secondary"
                    className="min-h-9 px-2"
                    onClick={() => handlePlayMidi(attachment)}
                    disabled={openingAttachment}
                    aria-label={`Tocar ${attachment.name}`}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>

          {merged.attachments.filter(isReadableAttachment).length > 0 ? (
            <div className="mt-3">
              <ScoreViewer
                attachments={merged.attachments.filter(isReadableAttachment)}
                title={piece.title}
                load={loadTeacherFile}
              />
            </div>
          ) : null}
        </Card>
      ) : null}

      <Card className="mt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <FileText className="h-4 w-4 shrink-0 text-slate-500" />
              Partitura ou foto
            </p>
          </div>

          {hasAttachments ? (
            <Badge tone="green">
              {attachments.length}{" "}
              {attachments.length === 1 ? "arquivo" : "arquivos"}
            </Badge>
          ) : null}
        </div>

        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          PDF ou fotos, um ou mais arquivos, de até 10 MB cada. Ficam só
          neste aparelho e não entram no backup JSON. Limite na nuvem: 25 MB
          por arquivo.
        </p>

        {!storageAvailable ? (
          <>
            <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
              Este navegador não permite guardar arquivos. Você ainda pode usar a
              peça, as anotações e o metrônomo normalmente.
            </p>

            {hasAttachments ? (
              <Button
                variant="danger"
                className="mt-3"
                onClick={handleRemoveReference}
                disabled={attachmentBusy}
              >
                <Trash2 className="h-4 w-4" />
                Remover referências
              </Button>
            ) : null}
          </>
        ) : hasAttachments ? (
          <>
            <ul className="mt-3 space-y-2">
              {attachments.map((attachment) => (
                <li
                  key={attachment.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-200">
                      {attachment.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {attachmentTypeLabel(attachment)}
                      {formatAttachmentSize(attachment.size)
                        ? ` · ${formatAttachmentSize(attachment.size)}`
                        : ""}
                    </p>
                  </div>
                  <Button
                    variant="subtle"
                    className="min-h-9 px-2"
                    onClick={() => handleDownloadAttachment(attachment)}
                    disabled={attachmentBusy || openingAttachment}
                    aria-label={`Baixar ${attachment.name}`}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="danger"
                    className="min-h-9 px-2"
                    onClick={() => handleRemoveAttachment(attachment)}
                    disabled={attachmentBusy}
                    aria-label={`Remover ${attachment.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {midiAttachment ? (
                <Button
                  onClick={handlePlayMidi}
                  disabled={attachmentBusy || openingAttachment}
                >
                  <Play className="h-4 w-4" />
                  {openingAttachment ? "Abrindo…" : "Tocar esta partitura"}
                </Button>
              ) : null}
              <Button
                variant={midiAttachment ? "secondary" : "primary"}
                onClick={() => fileInputRef.current?.click()}
                disabled={attachmentBusy}
              >
                <Upload className="h-4 w-4" />
                {attachmentBusy ? "Guardando…" : "Adicionar arquivos"}
              </Button>
            </div>

            {readableAttachments.length > 0 ? (
              <div className="mt-3">
                <ScoreViewer
                  attachments={readableAttachments}
                  title={piece.title}
                />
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
            {attachmentBusy ? "Guardando…" : "Escolher arquivos"}
          </Button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="application/pdf,image/*,.mid,.midi"
          className="sr-only"
          aria-label="Escolher partitura, foto ou MIDI (vários arquivos)"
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

      {isInRepertorio ? (
        <Button
          variant="danger"
          className="mt-6 w-full"
          onClick={handleDelete}
        >
          <Trash2 className="h-4 w-4" />
          Excluir peça
        </Button>
      ) : null}
    </div>
  );
}
