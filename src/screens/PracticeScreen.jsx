/**
 * Tela "Praticar": lista de rotinas.
 *
 * O que já funciona: criar, editar, iniciar e excluir rotinas, além da
 * prática livre. Arquivar e duplicar entram na F1-07.
 */

import {
  ListMusic,
  Pencil,
  Play,
  Plus,
  Timer,
  Trash2,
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
  onStartRoutine,
  onCreateRoutine,
  onEditRoutine,
  onDeleteRoutine,
  onStartFreePractice,
  onCreateStarterRoutine,
}) {
  const activeRoutines = routines.filter((routine) => !routine.archived);

  return (
    <div>
      <PageHeader
        eyebrow="Praticar"
        title="Suas rotinas"
        subtitle="Escolha um treino e leve o cronômetro para a sessão."
        action={
          <Button onClick={onCreateRoutine} className="shrink-0">
            <Plus className="h-4 w-4" />
            Nova rotina
          </Button>
        }
      />

      {activeRoutines.length === 0 ? (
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
      ) : (
        <div className="space-y-3">
          {activeRoutines.map((routine) => {
            const totalMinutes = calculateRoutineMinutes(routine);

            return (
              <Card key={routine.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-50">
                      {routine.title}
                    </h2>
                    {routine.description && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {routine.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone="slate">
                        {routine.items.length} exercício
                        {routine.items.length === 1 ? "" : "s"}
                      </Badge>
                      <Badge tone="amber">{totalMinutes} min</Badge>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button onClick={() => onStartRoutine(routine)}>
                      <Play className="h-4 w-4 fill-current" />
                      Iniciar
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => onEditRoutine(routine)}
                      aria-label={`Editar rotina ${routine.title}`}
                      title="Editar rotina"
                      className="px-3"
                    >
                      <Pencil className="h-4 w-4" />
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

                {routine.items.length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3">
                    {routine.items.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="truncate text-slate-300">
                          {item.name}
                        </span>
                        <span className="shrink-0 text-slate-500">
                          {item.minutes} min
                        </span>
                      </div>
                    ))}
                    {routine.items.length > 5 && (
                      <p className="pt-1 text-[10px] text-slate-600">
                        + {routine.items.length - 5} exercício
                        {routine.items.length - 5 === 1 ? "" : "s"}
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Card className="mt-4 border-sky-500/20 bg-sky-500/5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sky-500/20 bg-sky-500/10 text-sky-300">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Prática livre
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Um cronômetro sem rotina, para estudar o que você quiser.
              </p>
            </div>
          </div>

          <Button variant="secondary" onClick={onStartFreePractice}>
            Abrir cronômetro
          </Button>
        </div>
      </Card>

      <p className="mt-5 rounded-xl border border-dashed border-slate-800 px-4 py-3 text-center text-[11px] leading-relaxed text-slate-600">
        Em breve: duplicar, arquivar e organizar rotinas em pastas.
      </p>
    </div>
  );
}
