/**
 * Tela "Exercícios" (F5-04).
 *
 * Organizada em famílias tocáveis: um chip por família que recolhe e
 * expande a lista de exercícios da família abaixo dele. Cada exercício
 * abre a partitura; cada levada abre o LevadaPracticeScreen.
 */

import { useMemo, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { Badge, Card, PageHeader } from "../components/ui.jsx";
import { LEVELS } from "../domain.js";
import { getPattern, PATTERN_FAMILIES } from "../data/patterns/index.js";
import { formatKey } from "../lib/keys.js";

const LEVEL_LABELS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level.label]),
);

export function ExerciseScreen({
  levadas,
  patterns,
  onOpenLevada,
  onOpenPattern,
  onBack,
}) {
  const familias = useMemo(
    () =>
      PATTERN_FAMILIES.map((familia) => ({
        ...familia,
        patterns: patterns
          .filter((pattern) => pattern.tags.includes(familia.id))
          .filter((pattern) => getPattern(pattern.id)),
      })).filter(
        (familia) =>
          familia.patterns.length > 0 ||
          (familia.id === "levadas" && levadas.length > 0),
      ),
    [patterns, levadas],
  );

  const [abertas, setAbertas] = useState(() => new Set());

  const toggle = (id) =>
    setAbertas((atual) => {
      const prox = new Set(atual);
      if (prox.has(id)) prox.delete(id);
      else prox.add(id);
      return prox;
    });

  const aberta = (id) => abertas.has(id);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-transparent px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-slate-900"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        Biblioteca
      </button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Exercícios"
        subtitle="Escalas, arpejos, tríades e harmonia — levadas com metrônomo. Com ou sem partitura."
      />

      <div
        className="mb-5 flex flex-wrap items-center gap-2 overflow-x-auto"
        role="group"
        aria-label="Famílias de exercícios"
      >
        {familias.map((familia) => (
          <button
            key={familia.id}
            type="button"
            aria-expanded={aberta(familia.id)}
            onClick={() => toggle(familia.id)}
            className={
              aberta(familia.id)
                ? "flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm font-semibold text-amber-300 transition"
                : "flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-400 transition hover:bg-slate-800"
            }
          >
            {familia.label}
            <ChevronDown
              className={
                aberta(familia.id)
                  ? "h-4 w-4 rotate-180 transition-transform"
                  : "h-4 w-4 transition-transform"
              }
            />
          </button>
        ))}
      </div>

      {familias.map((familia) => (
        <section key={familia.id}>
          {aberta(familia.id) ? (
            <div className="space-y-2.5">
              {familia.id === "levadas" ? (
                levadas.map((levada) => (
                  <button
                    key={levada.id}
                    type="button"
                    onClick={() => onOpenLevada(levada)}
                    className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                  >
                    <Card className="flex items-start gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-100">
                          {levada.name}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge tone="amber">
                            {LEVEL_LABELS[levada.level] ?? levada.level}
                          </Badge>
                          <Badge tone="blue">{levada.style}</Badge>
                          <Badge>
                            {levada.bpmMin}–{levada.bpmMax} BPM
                          </Badge>
                          {levada.patternId && getPattern(levada.patternId) ? (
                            <Badge tone="green">Partitura tocável</Badge>
                          ) : null}
                        </div>
                      </div>
                    </Card>
                  </button>
                ))
              ) : (
                familia.patterns.map((pattern) => (
                  <button
                    key={pattern.id}
                    type="button"
                    onClick={() => onOpenPattern(pattern.id)}
                    className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                  >
                    <Card className="flex items-start gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-100">
                          {pattern.title}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge tone="amber">
                            {LEVEL_LABELS[pattern.level] ?? pattern.level}
                          </Badge>
                          {pattern.tonic && (
                            <Badge tone="blue">
                              {formatKey({
                                tonic: pattern.tonic,
                                mode: pattern.mode,
                              })}
                            </Badge>
                          )}
                          {pattern.timeSignature ? (
                            <Badge>{pattern.timeSignature}</Badge>
                          ) : null}
                          {pattern.bpm ? <Badge>{pattern.bpm} BPM</Badge> : null}
                          <Badge tone="green">Partitura tocável</Badge>
                        </div>
                      </div>
                    </Card>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}
