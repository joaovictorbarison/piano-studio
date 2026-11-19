/**
 * Tela "Catálogo de peças" (F2-03).
 *
 * O lugar único das peças: as do catálogo (domínio público e links legais)
 * e as do repertório pessoal (arquivo próprio), numa lista só, com a mesma
 * busca e os mesmos filtros. Em qualquer card dá para anexar o PDF ou a
 * foto direto — na peça do catálogo o anexo cria/acha a entrada no seu
 * repertório antes de guardar o arquivo.
 */

import { useMemo, useRef, useState } from "react";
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
  normalizePieceSearch,
} from "../data/pieceCatalog.js";
import { getPattern } from "../data/patterns/index.js";
import { LEVELS, PIECE_SOURCES, pieceAttachments } from "../domain.js";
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

const GENRE_OPTIONS = [...PIECE_GENRES, "Pessoal"];

const PIECE_KEYS = [...new Set(PIECE_CATALOG.map((piece) => piece.key))]
  .concat(["—"])
  .sort((a, b) => a.localeCompare(b, "pt-BR"));

export function PieceCatalogScreen({
  pieces,
  onAddPiece,
  onAttachToPiece,
  onAttachToCatalogPiece,
  onOpenPiece,
  onBack,
  onOpenPattern,
}) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [level, setLevel] = useState("");
  const [key, setKey] = useState("");
  const [onlyAttached, setOnlyAttached] = useState(false);
  const [attachTarget, setAttachTarget] = useState(null); // { kind, item } | null
  const fileInputRef = useRef(null);

  const catalogIds = useMemo(
    () => new Set(pieces.map((piece) => piece.catalogId).filter(Boolean)),
    [pieces],
  );

  // Anexos do repertório por catalogId (peças do catálogo já em estudo).
  const attachmentByCatalogId = useMemo(
    () => attachmentsByCatalogId(pieces),
    [pieces],
  );

  const cards = useMemo(() => {
    const own = (Array.isArray(pieces) ? pieces : [])
      .filter((piece) => piece && !piece.catalogId) // as que vieram do catálogo não repetem
      .map((piece) => ({
        kind: "own",
        id: piece.id,
        title: piece.title,
        composer: piece.composer || "Arquivo pessoal",
        genre: "Pessoal",
        level: piece.level,
        key: piece.key || "",
        source: piece.source,
        patternId: piece.patternId ?? null,
        description:
          piece.description || "Peça do seu repertório (arquivo pessoal).",
        piece,
      }));

    const catalog = PIECE_CATALOG.map((piece) => ({ kind: "catalog", ...piece }));

    return [...catalog, ...own];
  }, [pieces]);

  const hasAttachment = (item) =>
    item.kind === "own"
      ? pieceAttachments(item.piece).length > 0
      : attachmentByCatalogId.has(item.id);

  const visiblePieces = useMemo(() => {
    const q = normalizePieceSearch(query);

    const match = (item) => {
      if (q) {
        const haystack = normalizePieceSearch(
          `${item.title} ${item.composer}`,
        );
        if (!haystack.includes(q)) return false;
      }
      if (genre && item.genre !== genre) return false;
      if (level && item.level !== level) return false;
      if (key && item.key !== key) return false;
      if (onlyAttached && !hasAttachment(item)) return false;
      return true;
    };

    const filtered = cards.filter(match);

    // A trilha Brasil de Raiz usa trailOrder para se apresentar na ordem
    // pedagógica (1..3, depois 91..94). Sem trailOrder vai para o fim.
    if (genre === "Brasil") {
      const trailOrder = (item) =>
        Number.isFinite(item.trailOrder) ? item.trailOrder : Infinity;
      return [...filtered].sort((a, b) => trailOrder(a) - trailOrder(b));
    }

    return filtered;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, query, genre, level, key, onlyAttached, attachmentByCatalogId]);

  const pickFilesFor = (item) => {
    setAttachTarget(item);
    fileInputRef.current?.click();
  };

  const handleFilesChosen = (event) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);
    const target = attachTarget;
    // Limpa o input para permitir escolher os mesmos arquivos de novo depois.
    input.value = "";
    setAttachTarget(null);
    if (!target || files.length === 0) return;

    if (target.kind === "own") {
      onAttachToPiece?.(target.piece.id, files);
    } else {
      onAttachToCatalogPiece?.(target, files);
    }
  };

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Meu repertório
      </Button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Catálogo de peças"
        subtitle="As peças do catálogo e as suas, num só lugar. O conteúdo protegido aparece como link para uma fonte legal — anexe o seu PDF direto no card."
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
            options={GENRE_OPTIONS}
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
          {visiblePieces.map((item) => {
            const alreadyAdded =
              item.kind === "catalog" && catalogIds.has(item.id);
            const attached = hasAttachment(item);

            return (
              <Card key={`${item.kind}:${item.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold text-slate-100">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {item.composer}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge tone="amber">{item.genre}</Badge>
                      {item.level ? (
                        <Badge tone="blue">
                          {LEVEL_LABELS[item.level] ?? item.level}
                        </Badge>
                      ) : null}
                      {item.key ? <Badge>{item.key}</Badge> : null}
                      <Badge tone={SOURCE_TONES[item.source] ?? "slate"}>
                        {SOURCE_LABELS[item.source] ?? item.source}
                      </Badge>
                      {item.patternId && getPattern(item.patternId) ? (
                        <Badge tone="green">Partitura tocável</Badge>
                      ) : (
                        <Badge tone="slate">Sem partitura tocável</Badge>
                      )}
                      {attached ? (
                        <Badge tone="amber">
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          Partitura anexada
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-2">
                    {item.kind === "catalog" ? (
                      <>
                        {item.patternId && onOpenPattern ? (
                          <Button
                            variant="primary"
                            onClick={() => onOpenPattern(item.patternId)}
                          >
                            <Music className="h-4 w-4" />
                            Ver partitura
                          </Button>
                        ) : null}
                        <Button
                          variant={alreadyAdded ? "ghost" : "secondary"}
                          disabled={alreadyAdded}
                          onClick={() => onAddPiece(item)}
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
                      </>
                    ) : (
                      <Button variant="secondary" onClick={() => onOpenPiece?.(item.piece)}>
                        Abrir
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      onClick={() => pickFilesFor(item)}
                      aria-label={`Anexar partitura a ${item.title}`}
                      className="min-h-9"
                    >
                      <Paperclip className="h-4 w-4" />
                      Anexar
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Um único input escondido para todos os cards */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="application/pdf,image/*,.mid,.midi"
        className="sr-only"
        aria-label="Escolher arquivos para anexar"
        onChange={handleFilesChosen}
      />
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
