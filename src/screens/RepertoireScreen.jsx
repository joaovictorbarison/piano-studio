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

export function RepertoireScreen({ pieces, onOpenPiece, onOpenCatalog, onBack }) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("");

  const visiblePieces = useMemo(
    () => filterRepertoire(pieces, { query, stage }),
    [pieces, query, stage],
  );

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
          <Button onClick={onOpenCatalog}>
            <Plus className="h-4 w-4" />
            Adicionar
          </Button>
        }
      />

      {pieces.length === 0 ? (
        <EmptyState
          icon={Music}
          title="Seu repertório está vazio"
          description="Escolha uma peça do catálogo ou traga a sua própria partitura. O tempo de prática fica ligado a ela."
          action={
            <Button onClick={onOpenCatalog}>Explorar catálogo</Button>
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
