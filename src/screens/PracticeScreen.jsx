/**
 * Tela "Praticar": lista de rotinas.
 *
 * Ações disponíveis (F1-07): abrir detalhe, iniciar, editar, duplicar,
 * arquivar/desarquivar e excluir. Rotinas arquivadas ficam em uma seção
 * separada, para não sumirem sem explicação.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ListMusic,
  Pencil,
  Play,
  Plus,
  Timer,
  Trash2,
  MoreVertical,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "../components/ui.jsx";
import { calculateRoutineMinutes } from "../domain.js";

export function PracticeScreen({
  routines,
  assignedRoutines = [],
  onMarkAssignedComplete,
  onAcceptAssignedRoutine,
  pieces = [],
  onOpenRoutine,
  onStartRoutine,
  onCreateRoutine,
  onEditRoutine,
  onDuplicateRoutine,
  onToggleArchive,
  onDeleteRoutine,
  onStartFreePractice,
  onCreateStarterRoutine,
}) {
  const [freePieceId, setFreePieceId] = useState("");
  const sortedPieces = useMemo(
    () => [...pieces].sort((a, b) => a.title.localeCompare(b.title, "pt-BR")),
    [pieces],
  );
  const freePiece = freePieceId
    ? (pieces.find((piece) => piece.id === freePieceId) ?? null)
    : null;

  const [showArchived, setShowArchived] = useState(false);

  const activeRoutines = routines.filter((routine) => !routine.archived);
  const archivedRoutines = routines.filter((routine) => routine.archived);

  return (
    <div>
      <PageHeader
        eyebrow="Praticar"
        title="Suas rotinas"
        subtitle="Abra uma rotina para ver os detalhes ou inicie direto o treino."
        action={
          <Button onClick={onCreateRoutine} className="shrink-0">
            <Plus className="h-4 w-4" />
            Nova rotina
          </Button>
        }
      />

      {assignedRoutines.length > 0 && (
        <div className="mb-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-100">Tarefas do professor</h2>
          {assignedRoutines.map((routine) => (
            <Card key={routine.id} className="border-amber-500/20 bg-amber-500/5">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (routine.accepted && routine.acceptedRoutineId) {
                      const copy = routines.find((r) => r.id === routine.acceptedRoutineId);
                      if (copy) onOpenRoutine(copy);
                    } else if (onAcceptAssignedRoutine) {
                      onAcceptAssignedRoutine(routine);
                    }
                  }}
                  className="min-w-0 flex-1 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                >
                  <span className="flex items-center gap-1.5">
                    <h3 className="truncate text-base font-bold text-slate-50">{routine.title}</h3>
                    <Badge tone="amber">do professor</Badge>
                    {routine.accepted && <Badge tone="slate">aceita</Badge>}
                  </span>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {routine.items.length} exercício{routine.items.length === 1 ? "" : "s"} ·{" "}
                    {routine.completed ? "Concluída" : "Pendente"}
                  </p>
                </button>
                <div className="flex shrink-0 gap-2">
                  <Button onClick={() => onStartRoutine(routine)}>
                    <Play className="h-4 w-4 fill-current" />
                    Iniciar
                  </Button>
                  {!routine.accepted && onAcceptAssignedRoutine && (
                    <Button variant="secondary" onClick={() => onAcceptAssignedRoutine(routine)}>
                      Aceitar
                    </Button>
                  )}
                  {!routine.completed && onMarkAssignedComplete && (
                    <Button variant="secondary" onClick={() => onMarkAssignedComplete(routine.assignmentId)}>
                      <Check className="h-4 w-4" />
                      Concluir
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {routines.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="Nenhuma rotina ainda"
          description="Monte sua primeira rotina escolhendo exercícios do catálogo. Se preferir, comece pela rotina de exemplo."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={onCreateRoutine}>
                <Plus className="h-4 w-4" />
                Criar rotina
              </Button>
              <Button variant="secondary" onClick={onCreateStarterRoutine}>
                Usar rotina de exemplo
              </Button>
            </div>
          }
        />
      ) : activeRoutines.length === 0 ? (
        <Card className="px-6 py-8 text-center">
          <h2 className="text-base font-bold text-slate-100">
            Nenhuma rotina ativa
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-400">
            Todas as suas rotinas estão arquivadas. Abra a seção abaixo para
            recuperar uma delas ou crie uma nova.
          </p>
          <Button onClick={onCreateRoutine} className="mt-4">
            <Plus className="h-4 w-4" />
            Criar rotina
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {activeRoutines.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              onOpen={onOpenRoutine}
              onStart={onStartRoutine}
              onEdit={onEditRoutine}
              onDuplicate={onDuplicateRoutine}
              onToggleArchive={onToggleArchive}
              onDelete={onDeleteRoutine}
            />
          ))}
        </div>
      )}

      {archivedRoutines.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowArchived((previous) => !previous)}
            aria-expanded={showArchived}
            className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5 text-xs font-semibold text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
          >
            <span className="inline-flex items-center gap-2">
              <Archive className="h-4 w-4" />
              Rotinas arquivadas ({archivedRoutines.length})
            </span>
            <ChevronDown
              className={`h-4 w-4 transition ${showArchived ? "rotate-180" : ""}`}
            />
          </button>

          {showArchived && (
            <div className="mt-2 space-y-2">
              {archivedRoutines.map((routine) => (
                <Card key={routine.id} padding="p-4" className="opacity-80">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenRoutine(routine)}
                      className="min-w-0 flex-1 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                    >
                      <p className="truncate text-sm font-semibold text-slate-200">
                        {routine.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {routine.items.length} exercício
                        {routine.items.length === 1 ? "" : "s"} ·{" "}
                        {calculateRoutineMinutes(routine)} min
                      </p>
                    </button>

                    <div className="flex shrink-0 gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => onToggleArchive(routine)}
                      >
                        <ArchiveRestore className="h-4 w-4" />
                        Desarquivar
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => onDeleteRoutine(routine)}
                        aria-label={`Excluir rotina ${routine.title}`}
                        title="Excluir rotina"
                        className="px-3"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <Card className="mt-4 border-sky-500/20 bg-sky-500/5">
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-300">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Prática livre
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Um cronômetro sem rotina, para estudar o que você quiser — ou
                escolha uma peça do repertório para abrir a partitura dela.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={freePieceId}
              onChange={(event) => setFreePieceId(event.target.value)}
              aria-label="Peça do repertório (opcional)"
              className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
            >
              <option value="">Nenhuma — prática livre</option>
              {sortedPieces.map((piece) => (
                <option key={piece.id} value={piece.id}>
                  {piece.title}
                  {piece.composer ? ` — ${piece.composer}` : ""}
                </option>
              ))}
            </select>
            <Button
              variant="secondary"
              className="shrink-0"
              onClick={() => onStartFreePractice(freePiece)}
            >
              <Play className="h-4 w-4" />
              {freePiece ? `Praticar "${freePiece.title}"` : "Abrir cronômetro"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function RoutineCard({
  routine,
  onOpen,
  onStart,
  onEdit,
  onDuplicate,
  onToggleArchive,
  onDelete,
}) {
  const totalMinutes = calculateRoutineMinutes(routine);

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpen(routine)}
          className="min-w-0 flex-1 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
        >
          <span className="flex items-center gap-1.5">
            <h2 className="truncate text-base font-bold text-slate-50">
              {routine.title}
            </h2>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-600" />
          </span>

          {routine.description && (
            <span className="mt-1 block text-xs leading-relaxed text-slate-400">
              {routine.description}
            </span>
          )}

          <span className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="slate">
              {routine.items.length} exercício
              {routine.items.length === 1 ? "" : "s"}
            </Badge>
            <Badge tone="amber">{totalMinutes} min</Badge>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button onClick={() => onStart(routine)}>
            <Play className="h-4 w-4 fill-current" />
            Iniciar
          </Button>

          <RoutineMenu
            routine={routine}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onToggleArchive={onToggleArchive}
            onDelete={onDelete}
          />
        </div>
      </div>

      {routine.items.length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3">
          {routine.items.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 text-xs"
            >
              <span className="truncate text-slate-300">{item.name}</span>
              <span className="shrink-0 text-slate-500">{item.minutes} min</span>
            </div>
          ))}
          {routine.items.length > 3 && (
            <p className="pt-1 text-[10px] text-slate-600">
              + {routine.items.length - 3} exercício
              {routine.items.length - 3 === 1 ? "" : "s"}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

/**
 * Menu de ações da rotina.
 *
 * Fecha ao clicar fora ou apertar Esc. É o padrão de "menu suspenso" que
 * evita encher o cartão de botões no celular.
 */
function RoutineMenu({
  routine,
  onEdit,
  onDuplicate,
  onToggleArchive,
  onDelete,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const run = (action) => {
    setOpen(false);
    action(routine);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Mais ações para ${routine.title}`}
        className="grid h-11 w-11 place-items-center rounded-xl border border-slate-800 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-48 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 py-1 shadow-2xl shadow-black/40"
        >
          <MenuItem icon={Pencil} onClick={() => run(onEdit)}>
            Editar
          </MenuItem>
          <MenuItem icon={Copy} onClick={() => run(onDuplicate)}>
            Duplicar
          </MenuItem>
          <MenuItem
            icon={routine.archived ? ArchiveRestore : Archive}
            onClick={() => run(onToggleArchive)}
          >
            {routine.archived ? "Desarquivar" : "Arquivar"}
          </MenuItem>
          <div className="my-1 border-t border-slate-800" />
          <MenuItem icon={Trash2} danger onClick={() => run(onDelete)}>
            Excluir
          </MenuItem>
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, onClick, children, danger = false }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-xs font-medium transition ${
        danger
          ? "text-red-300 hover:bg-red-500/10"
          : "text-slate-300 hover:bg-slate-800 hover:text-slate-100"
      }`}
    >
      <Icon className="h-4 w-4" />
      {children}
    </button>
  );
}
