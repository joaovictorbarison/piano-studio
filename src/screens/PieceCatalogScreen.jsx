/**
 * Tela "Catálogo de peças" (F2-03).
 *
 * O lugar único das peças: as do catálogo (domínio público e links legais)
 * e as do repertório pessoal (arquivo próprio), organizadas por gênero
 * como menus que abrem. Em qualquer card dá para anexar o PDF ou a foto
 * direto — na peça do catálogo o anexo cria/acha a entrada no seu
 * repertório antes de guardar o arquivo.
 *
 * Card enxuto: fechado, mostra só título, compositor e os dois sinais que
 * importam (partitura tocável e anexo). Abrir revela a descrição e as
 * ações — a informação de licença/fonte não polui o card.
 */

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Music,
  Paperclip,
  Play,
  Plus,
  Search,
  X,
} from "lucide-react";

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
import { getEruditeScore } from "../data/eruditeScores.js";
import { LEVELS, pieceAttachments } from "../domain.js";
import { attachmentsByCatalogId } from "../lib/repertoire.js";
import { classNames } from "../lib/classNames.js";
import { getCatalogPlayback } from "../lib/catalogPlayability.js";
import { parseSmf } from "../lib/midiFile.js";
import { midiToPattern } from "../lib/midiToPattern.js";

const LEVEL_LABELS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level.label]),
);

const GENRE_ORDER = [...PIECE_GENRES, "Pessoal"];

const PIECE_KEYS = [...new Set(PIECE_CATALOG.map((piece) => piece.key))]
  .concat(["—"])
  .sort((a, b) => a.localeCompare(b, "pt-BR"));

export function PieceCatalogScreen({
  pieces,
  onAddPiece,
  onRemovePiece,
  onAttachToPiece,
  onAttachToCatalogPiece,
  onOpenPiece,
  onOpenCatalogPiece,
  onBack,
  onOpenPattern,
  onOpenPatternDraft,
}) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [key, setKey] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [onlyAttached, setOnlyAttached] = useState(false);
  const [attachTarget, setAttachTarget] = useState(null); // item | null
  const [openingScoreId, setOpeningScoreId] = useState(null);
  // Gêneros começam abertos para evitar cliques extras antes de ver as peças.
  const [collapsed, setCollapsed] = useState({}); // gênero -> bool
  const [openCards, setOpenCards] = useState(() => new Set()); // "kind:id"
  const fileInputRef = useRef(null);

  const handlePlayDirect = async (event, item, playback) => {
    event.stopPropagation();
    if (!playback) return;
    if (playback.kind === "pattern") {
      onOpenPattern?.(playback.patternId);
      return;
    }
    const eruditeScore = getEruditeScore(playback.catalogId);
    if (!eruditeScore || !onOpenPatternDraft) {
      onOpenCatalogPiece?.(item);
      return;
    }
    setOpeningScoreId(item.id);
    try {
      const response = await fetch(eruditeScore.src);
      if (!response.ok) throw new Error("Falha ao abrir partitura.");
      const parsed = parseSmf(new Uint8Array(await response.arrayBuffer()));
      const pattern = midiToPattern(parsed, {
        title: item.title,
        ...eruditeScore,
      });
      setOpeningScoreId(null);
      onOpenPatternDraft(pattern);
    } catch {
      setOpeningScoreId(null);
      onOpenCatalogPiece?.(item);
    }
  };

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

  const [showOnlyRepertorio, setShowOnlyRepertorio] = useState(false);

  const visiblePieces = useMemo(() => {
    const q = normalizePieceSearch(query);

    const match = (item) => {
      if (q) {
        const haystack = normalizePieceSearch(
          `${item.title} ${item.composer}`,
        );
        if (!haystack.includes(q)) return false;
      }
      if (selectedGenre && item.genre !== selectedGenre) return false;
      if (level && item.level !== level) return false;
      if (key && item.key !== key) return false;
      if (onlyAttached && !hasAttachment(item)) return false;
      return true;
    };

    const base = showOnlyRepertorio
      ? cards.filter((item) => item.kind === "own" || catalogIds.has(item.id))
      : cards;

    return base.filter(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, query, selectedGenre, level, key, onlyAttached, attachmentByCatalogId, showOnlyRepertorio]);

  // Agrupa por gênero e mantém a ordem da trilha Brasil de Raiz.
  const sections = useMemo(() => {
    const groups = new Map();

    for (const item of visiblePieces) {
      if (!groups.has(item.genre)) groups.set(item.genre, []);
      groups.get(item.genre).push(item);
    }

    return GENRE_ORDER.filter((genre) => groups.has(genre)).map((genre) => {
      let items = groups.get(genre);
      if (genre === "Brasil") {
        const trailOrder = (item) =>
          Number.isFinite(item.trailOrder) ? item.trailOrder : Infinity;
        items = [...items].sort((a, b) => trailOrder(a) - trailOrder(b));
      }
      return { genre, items };
    });
  }, [visiblePieces]);

  // Com busca/filtro ativo, o acordeon fica aberto para mostrar os resultados.
  const filtering = Boolean(query || level || key || onlyAttached);
  const isSectionOpen = (genre) => (filtering ? true : !collapsed[genre]);
  const toggleSection = (genre) =>
    setCollapsed((previous) => ({ ...previous, [genre]: !previous[genre] }));

  const cardKey = (item) => `${item.kind}:${item.id}`;
  const isCardOpen = (item) => openCards.has(cardKey(item));
  const toggleCard = (item) =>
    setOpenCards((previous) => {
      const next = new Set(previous);
      const keyName = cardKey(item);
      if (next.has(keyName)) next.delete(keyName);
      else next.add(keyName);
      return next;
    });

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
        subtitle="As peças do catálogo e as suas, num só lugar — toque no gênero para abrir. O conteúdo protegido aparece como link para uma fonte legal."
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <ListChip
          active={!showOnlyRepertorio}
          onClick={() => setShowOnlyRepertorio(false)}
          label="Todas as peças"
        />
        <ListChip
          active={showOnlyRepertorio}
          onClick={() => setShowOnlyRepertorio(true)}
          label="Meu repertório"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por gênero">
        <button
          type="button"
          onClick={() => setSelectedGenre("")}
          className={classNames(
            "min-h-9 rounded-full border px-3 text-xs font-semibold transition",
            !selectedGenre
              ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
              : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200",
          )}
        >
          Todos os gêneros
        </button>
        {GENRE_ORDER.map((genre) => (
          <button
            key={genre}
            type="button"
            onClick={() => setSelectedGenre((prev) => (prev === genre ? "" : genre))}
            className={classNames(
              "min-h-9 rounded-full border px-3 text-xs font-semibold transition",
              selectedGenre === genre
                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200",
            )}
          >
            {genre}
          </button>
        ))}
      </div>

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

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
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

      {sections.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm font-semibold text-slate-300">
            Nenhuma peça com esses filtros.
          </p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => {
              setQuery("");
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
          {sections.map(({ genre, items }) => {
            const open = isSectionOpen(genre);

            return (
              <section key={genre}>
                <button
                  type="button"
                  onClick={() => toggleSection(genre)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-800/50 px-3 py-2.5 text-left transition hover:border-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/90">
                      {genre}
                    </span>
                    <Badge tone="slate">
                      {items.length} {items.length === 1 ? "peça" : "peças"}
                    </Badge>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      open ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {open ? (
                  <div className="mt-1.5 space-y-1.5">
                    {items.map((item) => {
                      const cardOpen = isCardOpen(item);
                      const alreadyAdded =
                        item.kind === "catalog" && catalogIds.has(item.id);
                      const attached = hasAttachment(item);
                      const playback = getCatalogPlayback(item);

                      return (
                        <div
                          key={cardKey(item)}
                          className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60"
                        >
                          <div className="flex items-center gap-2 px-3 py-2 transition hover:bg-slate-900">
                            <button
                              type="button"
                              onClick={() => toggleCard(item)}
                              aria-expanded={cardOpen}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-slate-100">
                                  {item.title}
                                </span>
                                <span className="mt-0.5 block truncate text-xs text-slate-500">
                                  {item.composer}
                                </span>
                              </span>
                              {attached ? (
                                <Paperclip
                                  className="h-4 w-4 shrink-0 text-amber-300"
                                  aria-label="Partitura anexada"
                                />
                              ) : null}
                            </button>
                            {playback ? (
                              <Button
                                variant="primary"
                                className="min-h-9 shrink-0 px-3 text-xs"
                                disabled={openingScoreId === item.id}
                                onClick={(event) => handlePlayDirect(event, item, playback)}
                              >
                                <Play className="h-3.5 w-3.5" />
                                {openingScoreId === item.id ? "Abrindo…" : "Tocar"}
                              </Button>
                            ) : (
                              <Button
                                variant="secondary"
                                className="min-h-9 shrink-0 px-3 text-xs"
                                onClick={() =>
                                  item.kind === "own"
                                    ? onOpenPiece?.(item.piece)
                                    : onOpenCatalogPiece?.(item)
                                }
                              >
                                Abrir
                              </Button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleCard(item)}
                              aria-expanded={cardOpen}
                              aria-label={`Detalhes de ${item.title}`}
                              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
                            >
                              <ChevronDown
                                className={`h-4 w-4 transition-transform ${
                                  cardOpen ? "rotate-180" : ""
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          {cardOpen ? (
                            <div className="border-t border-slate-800 px-3 py-2.5">
                              <div className="flex flex-wrap gap-1.5">
                                {item.key ? <Badge>{item.key}</Badge> : null}
                                {item.level ? (
                                  <Badge tone="blue">
                                    {LEVEL_LABELS[item.level] ?? item.level}
                                  </Badge>
                                ) : null}
                                {item.kind === "own" ? (
                                  <Badge tone="amber">Arquivo pessoal</Badge>
                                ) : null}
                                {attached ? (
                                  <Badge tone="amber">
                                    <Paperclip
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Partitura anexada
                                  </Badge>
                                ) : null}
                                {playback ? (
                                  <Badge
                                    tone="green"
                                    title={
                                      playback.kind === "pdf"
                                        ? "Partitura original (PDF) — leitura sem notas caindo"
                                        : "Partitura tocável"
                                    }
                                  >
                                    {playback.kind === "pdf"
                                      ? "Partitura (PDF)"
                                      : "Partitura tocável"}
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                                {item.description}
                              </p>
                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                {item.kind === "catalog" ? (
                                  <>
                                    <Button
                                      variant="secondary"
                                      className="min-h-9 px-3 text-xs"
                                      onClick={() => onOpenCatalogPiece?.(item)}
                                    >
                                      Abrir
                                    </Button>
                                    <Button
                                      variant="secondary"
                                      className="min-h-9 px-3 text-xs"
                                      onClick={() =>
                                        alreadyAdded
                                          ? onRemovePiece?.(item)
                                          : onAddPiece(item)
                                      }
                                    >
                                      {alreadyAdded ? (
                                        <>
                                          <X className="h-4 w-4" />
                                          Remover do meu repertório
                                        </>
                                      ) : (
                                        <>
                                          <Plus className="h-4 w-4" />
                                          Adicionar ao meu repertório
                                        </>
                                      )}
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    variant="secondary"
                                    className="min-h-9 px-3 text-xs"
                                    onClick={() => onOpenPiece?.(item.piece)}
                                  >
                                    Abrir
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  className="min-h-9 px-3 text-xs"
                                  onClick={() => pickFilesFor(item)}
                                  aria-label={`Anexar partitura a ${item.title} (limite na nuvem: 25 MB por arquivo)`}
                                  title="Limite na nuvem: 25 MB por arquivo"
                                >
                                  <Paperclip className="h-3.5 w-3.5" />
                                  Anexar
                                </Button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </section>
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

/** Chip de filtro de peças — Todas as peças / Meu repertório. */
function ListChip({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={classNames(
        "min-h-11 rounded-full border px-3 text-xs font-bold uppercase tracking-wide transition",
        active
          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
          : "border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800",
      )}
    >
      {label}
    </button>
  );
}
