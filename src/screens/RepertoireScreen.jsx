/**
 * Tela "Meu repertório" (F2-03).
 *
 * Lista as peças que o aluno adicionou, com busca e filtro por estágio.
 * O detalhe de cada peça fica em `PieceDetailScreen`.
 */

import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Music, Plus, Search } from "lucide-react";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "../components/ui.jsx";
import { LEVELS, PIECE_SOURCES, PIECE_STAGES } from "../domain.js";
import { filterRepertoire } from "../lib/repertoire.js";
import { classNames } from "../lib/classNames.js";
import { getPattern } from "../data/patterns/index.js";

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

export function RepertoireScreen({
  pieces,
  onOpenPiece,
  onOpenCatalog,
  onCreatePiece,
  onBack,
}) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newComposer, setNewComposer] = useState("");
  const [newLevel, setNewLevel] = useState("");
  const [newKey, setNewKey] = useState("");
  const [formError, setFormError] = useState("");

  const visiblePieces = useMemo(
    () => filterRepertoire(pieces, { query, stage }),
    [pieces, query, stage],
  );

  const resetForm = () => {
    setNewTitle("");
    setNewComposer("");
    setNewLevel("");
    setNewKey("");
    setFormError("");
  };

  const cancelCreate = () => {
    setCreating(false);
    resetForm();
  };

  const submitNewPiece = () => {
    const title = newTitle.trim();

    if (!title) {
      setFormError("Dê um nome à peça para continuar.");
      return;
    }

    onCreatePiece({
      title,
      composer: newComposer.trim(),
      level: newLevel || null,
      key: newKey.trim(),
    });
    setCreating(false);
    resetForm();
  };

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Biblioteca
      </Button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Meu repertório"
        subtitle="As músicas que você está estudando, com estágio e anotações."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setCreating(true)}>
              <Music className="h-4 w-4" />
              Criar peça
            </Button>
            <Button onClick={onOpenCatalog}>
              <Plus className="h-4 w-4" />
              Catálogo
            </Button>
          </div>
        }
      />

      {creating ? (
        <Card className="mb-4">
          <h2 className="text-sm font-bold text-slate-100">
            Criar peça própria
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            A partitura ou foto pode ser anexada depois, no detalhe da peça.
          </p>

          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Título
              </span>
              <input
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Ex.: Minha música"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Compositor (opcional)
              </span>
              <input
                value={newComposer}
                onChange={(event) => setNewComposer(event.target.value)}
                placeholder="Ex.: Autor da letra"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Nível (opcional)
                </span>
                <select
                  value={newLevel}
                  onChange={(event) => setNewLevel(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
                >
                  <option value="">Não informado</option>
                  {LEVELS.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  Tom (opcional)
                </span>
                <input
                  value={newKey}
                  onChange={(event) => setNewKey(event.target.value)}
                  placeholder="Ex.: Dó maior"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
                />
              </label>
            </div>
          </div>

          {formError ? (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-200"
            >
              {formError}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={submitNewPiece}>Criar peça</Button>
            <Button variant="ghost" onClick={cancelCreate}>
              Cancelar
            </Button>
          </div>
        </Card>
      ) : null}

      {pieces.length === 0 ? (
        <EmptyState
          icon={Music}
          title="Seu repertório está vazio"
          description="Escolha uma peça do catálogo ou traga a sua própria partitura. O tempo de prática fica ligado a ela."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={onOpenCatalog}>Explorar catálogo</Button>
              <Button variant="secondary" onClick={() => setCreating(true)}>
                Criar peça própria
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <Card className="mb-4">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Buscar
              </span>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/60 px-3">
                <Search className="h-4 w-4 shrink-0 text-slate-500" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Título ou compositor"
                  className="min-h-11 w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-600"
                />
              </div>
            </label>

            <div className="mt-3 flex flex-wrap gap-2">
              <StageChip
                active={stage === ""}
                onClick={() => setStage("")}
                label="Todas"
              />
              {PIECE_STAGES.map((entry) => (
                <StageChip
                  key={entry.id}
                  active={stage === entry.id}
                  onClick={() => setStage(entry.id)}
                  label={entry.label}
                />
              ))}
            </div>
          </Card>

          {visiblePieces.length === 0 ? (
            <Card className="text-center">
              <p className="text-sm font-semibold text-slate-300">
                Nenhuma peça com esses filtros.
              </p>
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => {
                  setQuery("");
                  setStage("");
                }}
              >
                Limpar filtros
              </Button>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {visiblePieces.map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => onOpenPiece(piece)}
                  className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                >
                  <Card className="flex items-start gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm font-bold text-slate-100">
                        {piece.title}
                      </h2>
                      {piece.composer ? (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {piece.composer}
                        </p>
                      ) : null}
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge tone="amber">
                          {STAGE_LABELS[piece.stage] ?? piece.stage}
                        </Badge>
                        {piece.level ? (
                          <Badge tone="blue">
                            {LEVEL_LABELS[piece.level] ?? piece.level}
                          </Badge>
                        ) : null}
                        {piece.key ? <Badge>{piece.key}</Badge> : null}
                        <Badge tone={SOURCE_TONES[piece.source] ?? "slate"}>
                          {SOURCE_LABELS[piece.source] ?? piece.source}
                        </Badge>
                        {piece.patternId && getPattern(piece.patternId) ? (
                          <Badge tone="green">Partitura tocável</Badge>
                        ) : (
                          <Badge tone="slate">Sem partitura tocável</Badge>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-600 transition group-hover:text-slate-300" />
                  </Card>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StageChip({ active, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={classNames(
        "min-h-11 rounded-full border px-3 text-xs font-semibold transition",
        active
          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
          : "border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800",
      )}
    >
      {label}
    </button>
  );
}
