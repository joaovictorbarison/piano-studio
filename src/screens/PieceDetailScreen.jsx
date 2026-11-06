/**
 * Tela de detalhe de uma peça do repertório (F2-03).
 *
 * Mostra os metadados, a notação em texto (quando existe), o link legal para
 * obras protegidas, o estágio de estudo e as anotações. O anexo local chega
 * na tarefa F2-04.
 */

import { useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Save,
  Trash2,
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import {
  LEVELS,
  PIECE_SOURCES,
  PIECE_STAGES,
} from "../domain.js";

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
  requestConfirm,
  onBack,
  onUpdate,
  onDelete,
}) {
  const [stage, setStage] = useState(piece.stage);
  const [notes, setNotes] = useState(piece.notes);

  const dirty = stage !== piece.stage || notes !== piece.notes;

  const handleSave = () => {
    onUpdate(piece.id, { stage, notes });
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

      <Card className="border-dashed">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-300">
          <FileText className="h-4 w-4 text-slate-500" />
          Partitura ou foto
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Na próxima atualização você poderá anexar o seu PDF ou uma foto. O
          arquivo fica neste aparelho e não entra no backup JSON.
        </p>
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
