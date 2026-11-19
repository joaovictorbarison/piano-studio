/**
 * Tela "Catálogo de peças" (F2-03).
 *
 * O aluno explora a lista pronta e adiciona ao repertório pessoal. Peças com
 * fonte protegida entram apenas como metadados + link legal.
 */

import { useMemo, useState } from "react";
import { ArrowLeft, Check, Music, Paperclip, Plus, Search, X } from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
} from "../components/ui.jsx";
import {
  PIECE_CATALOG,
  PIECE_GENRES,
  filterPieces,
} from "../data/pieceCatalog.js";
import { getPattern } from "../data/patterns/index.js";
import { LEVELS, PIECE_SOURCES } from "../domain.js";
import { attachmentsByCatalogId } from "../lib/repertoire.js";

const LEVEL_LABELS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level.label]),
);

const SOURCE_LABELS = Object.fromEntries(
  PIECE_SOURCES.map((source) => [source.id, source.label]),
);

const SOURCE_TONES = {
  "public-domain": "green",
  link: "blue",
  "user-file": "amber",
};

const PIECE_KEYS = [...new Set(PIECE_CATALOG.map((piece) => piece.key))].sort(
  (a, b) => a.localeCompare(b, "pt-BR"),
);

export function PieceCatalogScreen({ pieces, onAddPiece, onBack, onOpenPattern }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [level, setLevel] = useState("");
  const [key, setKey] = useState("");
  const [onlyAttached, setOnlyAttached] = useState(false);

  const catalogIds = useMemo(
    () => new Set(pieces.map((piece) => piece.catalogId).filter(Boolean)),
    [pieces],
  );

  // Peças do catálogo que o aluno já tem no repertório com anexo (PDF ou foto).
  const attachmentByCatalogId = useMemo(
    () => attachmentsByCatalogId(pieces),
    [pieces],
  );

  const visiblePieces = useMemo(() => {
    const filtered = filterPieces({ query, genre, level, key });

    const ordered = (() => {
      // A trilha Brasil de Raiz usa trailOrder para se apresentar na ordem
      // pedagógica (1..3, depois 91..94). Sem trailOrder vai para o fim.
      if (genre !== "Brasil") return filtered;

      const trailOrder = (piece) =>
        Number.isFinite(piece.trailOrder) ? piece.trailOrder : Infinity;

      return [...filtered].sort((a, b) => trailOrder(a) - trailOrder(b));
    })();

    return onlyAttached
      ? ordered.filter((piece) => attachmentByCatalogId.has(piece.id))
      : ordered;
  }, [query, genre, level, key, onlyAttached, attachmentByCatalogId]);

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Meu repertório
      </Button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Catálogo de peças"
        subtitle="Escolha uma peça para adicionar ao seu repertório. O conteúdo protegido aparece como link para uma fonte legal."
      />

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

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FilterSelect
            label="Gênero"
            value={genre}
            onChange={setGenre}
            options={PIECE_GENRES}
          />
          <FilterSelect
            label="Nível"
            value={level}
            onChange={setLevel}
            options={LEVELS.map((entry) => ({
              value: entry.id,
              label: entry.label,
            }))}
          />
          <FilterSelect
            label="Tom"
            value={key}
            onChange={setKey}
            options={PIECE_KEYS}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyAttached((previous) => !previous)}
            aria-pressed={onlyAttached}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold uppercase tracking-wide transition ${
              onlyAttached
                ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                : "border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
            Só com partitura anexada
            {onlyAttached ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : null}
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {visiblePieces.length === 1
            ? "1 peça encontrada"
            : `${visiblePieces.length} peças encontradas`}
          {onlyAttached ? " (com partitura anexada)" : ""}
        </p>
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
              setGenre("");
              setLevel("");
              setKey("");
              setOnlyAttached(false);
            }}
          >
            Limpar filtros
          </Button>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {visiblePieces.map((piece) => {
            const alreadyAdded = catalogIds.has(piece.id);

            return (
              <Card key={piece.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold text-slate-100">
                      {piece.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {piece.composer}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge tone="amber">{piece.genre}</Badge>
                      <Badge tone="blue">
                        {LEVEL_LABELS[piece.level] ?? piece.level}
                      </Badge>
                      <Badge>{piece.key}</Badge>
                      <Badge tone={SOURCE_TONES[piece.source] ?? "slate"}>
                        {SOURCE_LABELS[piece.source] ?? piece.source}
                      </Badge>
                      {piece.patternId && getPattern(piece.patternId) ? (
                        <Badge tone="green">Partitura tocável</Badge>
                      ) : (
                        <Badge tone="slate">Sem partitura tocável</Badge>
                      )}
                      {attachmentByCatalogId.has(piece.id) ? (
                        <Badge tone="amber">
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          Partitura anexada
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {piece.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-2">
                    {piece.patternId && onOpenPattern ? (
                      <Button
                        variant="primary"
                        onClick={() => onOpenPattern(piece.patternId)}
                      >
                        <Music className="h-4 w-4" />
                        Ver partitura
                      </Button>
                    ) : null}
                    <Button
                      variant={alreadyAdded ? "ghost" : "secondary"}
                      disabled={alreadyAdded}
                      onClick={() => onAddPiece(piece)}
                    >
                      {alreadyAdded ? (
                        <>
                          <Check className="h-4 w-4" />
                          No repertório
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Adicionar
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
      >
        <option value="">Todos</option>
        {options.map((entry) => {
          const option =
            typeof entry === "string" ? { value: entry, label: entry } : entry;

          return (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}
