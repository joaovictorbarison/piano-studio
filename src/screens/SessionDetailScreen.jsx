/**
 * Detalhe de uma sessão de prática (F1-17).
 *
 * Mostra o que foi feito naquele treino: rotina, data, horário, duração,
 * anotação e o tempo de cada exercício.
 *
 * Sessões antigas (antes de 04/11/2026) só têm os nomes dos exercícios.
 * Nesse caso, a tela avisa que o tempo por exercício não foi registrado —
 * em vez de inventar números.
 */

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Music,
  StickyNote,
  Timer,
} from "lucide-react";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "../components/ui.jsx";
import { getSessionItems } from "../domain.js";
import { describeAccompaniment } from "../lib/backing.js";
import { getPieceTitle } from "../lib/repertoire.js";
import { formatSeconds } from "../lib/stats.js";

function formatLongDate(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(isoDate) {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function SessionDetailScreen({ session, pieces = [], onBack }) {
  const items = getSessionItems(session);
  const startTime = formatTime(session.startedAt);
  const endTime = formatTime(session.endedAt);
  const hasTimedItems = items.some((item) => item.seconds !== null);

  return (
    <div>
      <PageHeader
        eyebrow="Detalhe da sessão"
        title={session.routineTitle}
        subtitle={formatLongDate(session.date)}
        action={
          <Button variant="ghost" onClick={onBack} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Card padding="p-4">
          <Timer className="h-4 w-4 text-amber-300" />
          <p className="mt-2 text-xl font-bold text-slate-50">
            {session.minutes} min
          </p>
          <p className="text-[10px] text-slate-500">duração total</p>
        </Card>

        <Card padding="p-4">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <p className="mt-2 text-xl font-bold text-slate-50">
            {items.filter((item) => item.completed).length}
          </p>
          <p className="text-[10px] text-slate-500">
            exercício{items.length === 1 ? "" : "s"} concluído
            {items.length === 1 ? "" : "s"}
          </p>
        </Card>

        <Card padding="p-4" className="col-span-2 sm:col-span-1">
          <Clock className="h-4 w-4 text-sky-300" />
          <p className="mt-2 text-sm font-bold text-slate-50">
            {startTime && endTime ? `${startTime} — ${endTime}` : "—"}
          </p>
          <p className="text-[10px] text-slate-500">início e fim</p>
        </Card>
      </div>

      {session.note && (
        <Card className="mt-3 border-amber-500/15 bg-amber-500/5">
          <div className="flex items-start gap-2.5">
            <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-amber-200/80">
                Sua anotação
              </h2>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                {session.note}
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-100">
            Exercícios desta sessão
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {hasTimedItems && <Badge tone="slate">tempo por exercício</Badge>}
            {session.metronome && (
              <>
                {session.metronome.audioTrackId ? (
                  <Badge tone="slate">
                    <Music className="h-3 w-3" />
                    {describeAccompaniment(session.metronome)}
                  </Badge>
                ) : (
                  <>
                    <Badge tone="slate">
                      <Timer className="h-3 w-3" />
                      {session.metronome.bpm} BPM ·{" "}
                      {session.metronome.signature}
                    </Badge>
                    {session.metronome.grooveId && (
                      <Badge tone="amber">
                        <Music className="h-3 w-3" />
                        {describeAccompaniment(session.metronome)}
                      </Badge>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={Music}
            title="Sem exercícios registrados"
            description="Esta foi uma prática livre: o tempo total foi salvo, mas não havia exercícios para detalhar."
          />
        ) : (
          <div className="space-y-2">
            {!hasTimedItems && (
              <p className="rounded-xl border border-dashed border-slate-800 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
                Esta sessão foi salva antes de o app registrar o tempo por
                exercício. Os nomes estão aqui, mas os tempos não foram
                guardados.
              </p>
            )}

            {items.map((item, index) => {
              const time = formatSeconds(item.seconds);

              return (
                <Card key={`${item.name}-${index}`} padding="p-4">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-800 text-[11px] font-bold text-slate-400">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-200">
                          {item.name}
                        </p>
                        {item.completed && (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                      </div>

                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {time ? `Tempo: ${time}` : "Tempo não registrado"}
                      </p>

                      {item.pieceIds?.length > 0 && (
                        <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-emerald-300/80">
                          <Music className="h-3 w-3" />
                          Repertório ·{" "}
                          {item.pieceIds
                            .map((id) => getPieceTitle(pieces, id, item.name))
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[10px] text-slate-600">
        <CalendarDays className="h-3 w-3" />
        Registrada em{" "}
        {new Intl.DateTimeFormat("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(session.createdAt))}
      </p>
    </div>
  );
}
