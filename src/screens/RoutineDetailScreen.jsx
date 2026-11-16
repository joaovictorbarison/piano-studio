/**
 * Detalhe da rotina (F1-08).
 *
 * Serve para conferir o treino antes de começar: todos os exercícios, a
 * orientação de cada um, a duração e quando a rotina foi criada.
 *
 * Existe separado da lista porque a lista precisa ser curta. O detalhe pode
 * ser completo sem poluir a tela "Praticar".
 */

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarDays,
  Clock,
  Copy,
  ListMusic,
  Music,
  Pencil,
  Play,
  Timer,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  PageHeader,
} from "../components/ui.jsx";
import { ExerciseScore } from "../components/ExerciseScore.jsx";
import {
  EXERCISE_CATALOG,
  EXERCISE_CATEGORIES,
} from "../data/exerciseCatalog.js";
import { getLevada } from "../data/levadaCatalog.js";
import { calculateRoutineMinutes } from "../domain.js";
import { getPieceById, getPieceTitle } from "../lib/repertoire.js";

function formatDate(isoDate) {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function categoryLabel(categoryId) {
  if (!categoryId) return null;
  return EXERCISE_CATEGORIES.find((entry) => entry.id === categoryId)?.label ?? null;
}

export function RoutineDetailScreen({
  routine,
  pieces = [],
  onOpenPiece,
  onStart,
  onEdit,
  onDuplicate,
  onToggleArchive,
  onBack,
}) {
  const totalMinutes = calculateRoutineMinutes(routine);

  return (
    <div>
      <PageHeader
        eyebrow="Detalhe da rotina"
        title={routine.title}
        subtitle={routine.description || "Sem descrição."}
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      <Card className="border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-slate-900/80 to-slate-900/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="amber">
            <Timer className="h-3 w-3" />
            {totalMinutes} min
          </Badge>
          <Badge tone="slate">
            {routine.items.length} exercício
            {routine.items.length === 1 ? "" : "s"}
          </Badge>
          {routine.archived && <Badge tone="red">arquivada</Badge>}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button onClick={() => onStart(routine)} className="col-span-2">
            <Play className="h-4 w-4 fill-current" />
            Iniciar treino
          </Button>
          <Button variant="secondary" onClick={() => onEdit(routine)}>
            <Pencil className="h-4 w-4" />
            Editar
          </Button>
          <Button variant="secondary" onClick={() => onDuplicate(routine)}>
            <Copy className="h-4 w-4" />
            Duplicar
          </Button>
        </div>

        <button
          type="button"
          onClick={() => onToggleArchive(routine)}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/60 hover:text-slate-200"
        >
          {routine.archived ? (
            <>
              <ArchiveRestore className="h-4 w-4" />
              Desarquivar rotina
            </>
          ) : (
            <>
              <Archive className="h-4 w-4" />
              Arquivar rotina
            </>
          )}
        </button>
      </Card>

      <div className="mt-4">
        <h2 className="mb-2 text-sm font-bold text-slate-100">
          Exercícios, na ordem
        </h2>

        {routine.items.length === 0 ? (
          <Card className="text-center text-sm text-slate-500">
            Esta rotina ainda não tem exercícios.
          </Card>
        ) : (
          <ol className="space-y-2">
            {routine.items.map((item, index) => {
              const label = categoryLabel(item.category);
              const pieceId = item.pieceIds?.[0] ?? null;
              const linkedPiece = pieceId ? getPieceById(pieces, pieceId) : null;
              const levada = item.levadaId ? getLevada(item.levadaId) : null;
              const exercise = item.exerciseId
                ? EXERCISE_CATALOG.find((entry) => entry.id === item.exerciseId)
                : null;
              const patternId =
                exercise?.patternId ?? levada?.patternId ?? null;

              return (
                <li key={item.id}>
                  <Card padding="p-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-800 text-xs font-bold text-slate-400">
                        {index + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-100">
                            {item.name}
                          </p>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="h-3 w-3" />
                            {item.minutes} min
                          </span>
                        </div>

                        {item.notes && (
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                            {item.notes}
                          </p>
                        )}

                        {patternId ? (
                          <ExerciseScore patternId={patternId} />
                        ) : null}

                        {(pieceId || levada) && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {pieceId &&
                              (linkedPiece && onOpenPiece ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenPiece(linkedPiece)}
                                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                                >
                                  <Music className="h-3.5 w-3.5" />
                                  Repertório ·{" "}
                                  {getPieceTitle(pieces, pieceId, item.name)}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-[11px] text-slate-500">
                                  <Music className="h-3.5 w-3.5" />
                                  Repertório ·{" "}
                                  {getPieceTitle(pieces, pieceId, item.name)}
                                </span>
                              ))}

                            {levada && (
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/20 bg-sky-500/10 px-3 py-2 text-[11px] font-semibold text-sky-300">
                                <ListMusic className="h-3.5 w-3.5" />
                                Levada · {levada.name}
                              </span>
                            )}
                          </div>
                        )}

                        {label && (
                          <p className="mt-1.5 text-[10px] uppercase tracking-wide text-slate-600">
                            {label}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <p className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[10px] text-slate-600">
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="h-3 w-3" />
          Criada em {formatDate(routine.createdAt)}
        </span>
        {routine.updatedAt && routine.updatedAt !== routine.createdAt && (
          <span>Atualizada em {formatDate(routine.updatedAt)}</span>
        )}
      </p>
    </div>
  );
}
