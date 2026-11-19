/**
 * Editor de rotina (F1-06).
 *
 * Duas formas de adicionar exercício:
 * 1. escolher do catálogo (lista pronta, com busca e filtro por categoria);
 * 2. escrever um exercício livre, para o que não estiver na lista.
 *
 * O item salvo guarda uma cópia do nome (`name`) e, quando veio do catálogo,
 * também o vínculo (`exerciseId`) e a categoria. Assim o histórico não muda
 * se o catálogo mudar depois.
 */

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  Clock,
  ListMusic,
  Music,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
} from "../components/ui.jsx";
import {
  EXERCISE_CATEGORIES,
  getCatalogExercise,
  searchCatalog,
} from "../data/exerciseCatalog.js";
import { LEVADA_CATALOG, getLevada } from "../data/levadaCatalog.js";
import {
  createRoutineItem,
  validateRoutineDraft,
} from "../domain.js";
import { classNames } from "../lib/classNames.js";

const MAX_MINUTES = 180;

export function RoutineEditorScreen({
  routine,
  initialItems = [],
  pieces = [],
  requestConfirm,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(routine);

  // Rotina `null` com itens iniciais = rascunho pré-preenchido (ex.: sugestões do quiz).
  const effectiveInitialItems = routine?.items ?? initialItems;

  const [title, setTitle] = useState(routine?.title ?? "");
  const [description, setDescription] = useState(routine?.description ?? "");
  const [items, setItems] = useState(() =>
    effectiveInitialItems.map((item) => ({ ...item })),
  );
  const [errors, setErrors] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(null);
  const [freeName, setFreeName] = useState("");
  const [freeMinutes, setFreeMinutes] = useState(5);
  const [selectedPieceId, setSelectedPieceId] = useState("");
  const [selectedLevadaId, setSelectedLevadaId] = useState("");

  /**
   * "Foto" do estado inicial. Serve para saber se há alterações não salvas.
   * Sem isso, fechar o editor poderia descartar um treino inteiro em silêncio.
   */
  const [initialSignature] = useState(() =>
    JSON.stringify({
      title: routine?.title ?? "",
      description: routine?.description ?? "",
      items: effectiveInitialItems,
    }),
  );

  const isDirty = useMemo(
    () =>
      JSON.stringify({ title, description, items }) !== initialSignature,
    [title, description, items, initialSignature],
  );

  const totalMinutes = items.reduce(
    (total, item) => total + (Number(item.minutes) || 0),
    0,
  );

  const filtered = useMemo(
    () => searchCatalog({ query, category }),
    [query, category],
  );

  const addedIds = useMemo(
    () => new Set(items.map((item) => item.exerciseId).filter(Boolean)),
    [items],
  );

  const addFromCatalog = (exercise) => {
    if (addedIds.has(exercise.id)) return;

    setItems((previous) => [
      ...previous,
      createRoutineItem({
        name: exercise.name,
        minutes: exercise.minutes,
        notes: exercise.guidance,
        exerciseId: exercise.id,
        category: exercise.category,
      }),
    ]);
    setErrors([]);
  };

  const addFreeExercise = () => {
    const name = freeName.trim();
    if (!name) return;

    setItems((previous) => [
      ...previous,
      createRoutineItem({ name, minutes: freeMinutes }),
    ]);
    setFreeName("");
    setFreeMinutes(5);
    setErrors([]);
  };

  const addedPieceIds = useMemo(
    () => new Set(items.flatMap((item) => item.pieceIds ?? [])),
    [items],
  );

  const addedLevadaIds = useMemo(
    () => new Set(items.map((item) => item.levadaId).filter(Boolean)),
    [items],
  );

  const addPiece = () => {
    const piece = pieces.find((entry) => entry.id === selectedPieceId);
    if (!piece || addedPieceIds.has(piece.id)) return;

    setItems((previous) => [
      ...previous,
      createRoutineItem({
        name: piece.title,
        minutes: 10,
        notes: piece.composer
          ? `Repertório · ${piece.composer}`
          : "Repertório",
        category: "repertorio",
        pieceIds: [piece.id],
      }),
    ]);
    setSelectedPieceId("");
    setErrors([]);
  };

  const addLevada = () => {
    const levada = getLevada(selectedLevadaId);
    if (!levada || addedLevadaIds.has(levada.id)) return;

    setItems((previous) => [
      ...previous,
      createRoutineItem({
        name: levada.name,
        minutes: levada.suggestedMinutes,
        notes: levada.description,
        category: "tecnica",
        levadaId: levada.id,
      }),
    ]);
    setSelectedLevadaId("");
    setErrors([]);
  };

  const removeItem = (itemId) => {
    setItems((previous) => previous.filter((item) => item.id !== itemId));
  };

  const changeMinutes = (itemId, delta) => {
    setItems((previous) =>
      previous.map((item) => {
        if (item.id !== itemId) return item;

        const next = Math.min(
          MAX_MINUTES,
          Math.max(1, (Number(item.minutes) || 0) + delta),
        );
        return { ...item, minutes: next };
      }),
    );
  };

  const moveItem = (index, direction) => {
    setItems((previous) => {
      const target = index + direction;
      if (target < 0 || target >= previous.length) return previous;

      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleCancel = async () => {
    if (!isDirty) {
      onCancel();
      return;
    }

    const confirmed = await requestConfirm({
      title: "Descartar alterações?",
      description: "As mudanças feitas nesta rotina não serão salvas.",
      confirmLabel: "Descartar",
      cancelLabel: "Continuar editando",
      tone: "danger",
    });

    if (confirmed) onCancel();
  };

  const handleSave = () => {
    const draft = { title, description, items };
    const problems = validateRoutineDraft(draft);

    if (problems.length > 0) {
      setErrors(problems);
      return;
    }

    setErrors([]);
    onSave(draft);
  };

  return (
    <div>
      <PageHeader
        eyebrow={isEditing ? "Editar rotina" : "Nova rotina"}
        title={isEditing ? "Ajuste seu treino" : "Monte seu treino"}
        subtitle="Escolha exercícios do catálogo ou escreva os seus. Você pode mudar a ordem depois."
        action={
          <Button variant="ghost" onClick={handleCancel} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      {errors.length > 0 && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <p className="font-semibold">Não foi possível salvar:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-red-200/80">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <Card>
        <label
          htmlFor="routine-title"
          className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
        >
          Título da rotina
        </label>
        <input
          id="routine-title"
          type="text"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (errors.length > 0) setErrors([]);
          }}
          placeholder="Ex.: Técnica de 30 min"
          maxLength={60}
          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
        />

        <label
          htmlFor="routine-description"
          className="mt-4 block text-[11px] font-bold uppercase tracking-wider text-slate-400"
        >
          Descrição <span className="font-normal text-slate-600">(opcional)</span>
        </label>
        <textarea
          id="routine-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Para que serve esta rotina?"
          rows={2}
          className="mt-2 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
        />
      </Card>

      <Card className="mt-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-100">
            Exercícios da rotina
          </h2>
          <Badge tone="amber">
            <Clock className="h-3 w-3" />
            {totalMinutes} min
          </Badge>
        </div>

        {items.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-800 px-3 py-5 text-center text-xs leading-relaxed text-slate-500">
            Nenhum exercício ainda. Escolha um abaixo ou escreva o seu.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {items.map((item, index) => {
              const catalogEntry = getCatalogExercise(item.exerciseId);

              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/50 p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-800 text-[11px] font-bold text-slate-400">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-200">
                        {item.name}
                      </p>
                      {item.notes && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                          {item.notes}
                        </p>
                      )}
                      {catalogEntry && (
                        <p className="mt-1 text-[10px] text-slate-600">
                          do catálogo ·{" "}
                          {EXERCISE_CATEGORIES.find(
                            (entry) => entry.id === item.category,
                          )?.label ?? item.category}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => changeMinutes(item.id, -1)}
                        aria-label={`Diminuir 1 minuto de ${item.name}`}
                        className="grid h-11 w-11 place-items-center rounded-lg border border-slate-700 text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
                        disabled={item.minutes <= 1}
                      >
                        −
                      </button>
                      <span className="min-w-14 text-center text-xs font-semibold text-slate-300">
                        {item.minutes} min
                      </span>
                      <button
                        type="button"
                        onClick={() => changeMinutes(item.id, 1)}
                        aria-label={`Aumentar 1 minuto de ${item.name}`}
                        className="grid h-11 w-11 place-items-center rounded-lg border border-slate-700 text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
                        disabled={item.minutes >= MAX_MINUTES}
                      >
                        +
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveItem(index, -1)}
                        aria-label={`Mover ${item.name} para cima`}
                        disabled={index === 0}
                        className="grid h-11 w-11 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, 1)}
                        aria-label={`Mover ${item.name} para baixo`}
                        disabled={index === items.length - 1}
                        className="grid h-11 w-11 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remover ${item.name}`}
                        className="grid h-11 w-11 place-items-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <Card className="mt-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-300" />
          <h2 className="text-sm font-bold text-slate-100">
            Escolher do catálogo
          </h2>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar exercício..."
            aria-label="Buscar exercício no catálogo"
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
          />
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          <CategoryChip
            active={category === null}
            onClick={() => setCategory(null)}
          >
            Todos
          </CategoryChip>
          {EXERCISE_CATEGORIES.map((entry) => (
            <CategoryChip
              key={entry.id}
              active={category === entry.id}
              onClick={() => setCategory(entry.id)}
            >
              {entry.label}
            </CategoryChip>
          ))}
        </div>

        <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 px-3 py-6 text-center text-xs text-slate-500">
              Nenhum exercício encontrado. Você pode escrever o seu abaixo.
            </p>
          ) : (
            filtered.map((exercise) => {
              const added = addedIds.has(exercise.id);

              return (
                <div
                  key={exercise.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-200">
                      {exercise.name}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
                      {exercise.guidance}
                    </p>
                  </div>

                  <span className="shrink-0 text-[10px] text-slate-500">
                    {exercise.minutes} min
                  </span>

                  <button
                    type="button"
                    onClick={() => addFromCatalog(exercise)}
                    disabled={added}
                    aria-label={
                      added
                        ? `${exercise.name} já adicionado`
                        : `Adicionar ${exercise.name}`
                    }
                    className={classNames(
                      "grid h-11 w-11 shrink-0 place-items-center rounded-lg border transition",
                      added
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/25 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
                    )}
                  >
                    {added ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-sky-300" />
          <h2 className="text-sm font-bold text-slate-100">
            Escrever um exercício
          </h2>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          Use quando o exercício não estiver no catálogo. Ele fica só nesta
          rotina.
        </p>

        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            addFreeExercise();
          }}
        >
          <input
            type="text"
            value={freeName}
            onChange={(event) => setFreeName(event.target.value)}
            placeholder="Ex.: Escala de Mi menor"
            aria-label="Nome do exercício livre"
            maxLength={80}
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={MAX_MINUTES}
              value={freeMinutes}
              onChange={(event) => {
                const value = Number(event.target.value);
                setFreeMinutes(
                  Number.isFinite(value)
                    ? Math.min(MAX_MINUTES, Math.max(1, value))
                    : 1,
                );
              }}
              aria-label="Minutos do exercício livre"
              className="min-h-11 w-20 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={!freeName.trim()}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </div>
        </form>
      </Card>

      <Card className="mt-3">
        <div className="flex items-center gap-2">
          <Music className="h-4 w-4 text-emerald-300" />
          <h2 className="text-sm font-bold text-slate-100">
            Peças do repertório
          </h2>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          A prática desta peça fica ligada ao seu repertório no histórico.
        </p>

        {pieces.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-800 px-3 py-4 text-center text-xs leading-relaxed text-slate-500">
            Nenhuma peça no repertório ainda. Adicione uma na Biblioteca e ela
            aparece aqui.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select
              value={selectedPieceId}
              onChange={(event) => setSelectedPieceId(event.target.value)}
              aria-label="Escolher peça do repertório"
              className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
            >
              <option value="">Escolha uma peça</option>
              {pieces.map((piece) => {
                const added = addedPieceIds.has(piece.id);

                return (
                  <option key={piece.id} value={piece.id} disabled={added}>
                    {piece.title}
                    {piece.composer ? ` — ${piece.composer}` : ""}
                    {added ? " (já na rotina)" : ""}
                  </option>
                );
              })}
            </select>

            <Button
              variant="secondary"
              onClick={addPiece}
              disabled={!selectedPieceId || addedPieceIds.has(selectedPieceId)}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" />
              Adicionar peça
            </Button>
          </div>
        )}
      </Card>

      <Card className="mt-3">
        <div className="flex items-center gap-2">
          <ListMusic className="h-4 w-4 text-sky-300" />
          <h2 className="text-sm font-bold text-slate-100">Levadas</h2>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          Padrões rítmicos do catálogo, com a duração sugerida.
        </p>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <select
            value={selectedLevadaId}
            onChange={(event) => setSelectedLevadaId(event.target.value)}
            aria-label="Escolher levada"
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
          >
            <option value="">Escolha uma levada</option>
            {LEVADA_CATALOG.map((levada) => {
              const added = addedLevadaIds.has(levada.id);

              return (
                <option key={levada.id} value={levada.id} disabled={added}>
                  {levada.name} · {levada.style} · {levada.suggestedMinutes}{" "}
                  min
                  {added ? " (já na rotina)" : ""}
                </option>
              );
            })}
          </select>

          <Button
            variant="secondary"
            onClick={addLevada}
            disabled={!selectedLevadaId || addedLevadaIds.has(selectedLevadaId)}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" />
            Adicionar levada
          </Button>
        </div>
      </Card>

      <div className="sticky bottom-20 z-10 mt-4 md:bottom-4">
        <Card className="flex items-center justify-between gap-3 border-slate-700 bg-slate-900/95 p-3 shadow-2xl backdrop-blur">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-500">
              Total
            </p>
            <p className="text-lg font-bold text-slate-50">
              {totalMinutes} min
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant="ghost" onClick={handleCancel}>
              <X className="h-4 w-4" />
              Cancelar
            </Button>
            <Button onClick={handleSave}>
              <Check className="h-4 w-4" />
              {isEditing ? "Salvar alterações" : "Criar rotina"}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function CategoryChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={classNames(
        "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 text-[11px] font-semibold transition",
        active
          ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
          : "border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
      )}
    >
      {children}
    </button>
  );
}
