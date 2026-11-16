/**
 * Tela "Levadas" (F2-07).
 *
 * Lista os padrões rítmicos do catálogo com busca e filtros. Cada cartão
 * mostra o essencial para o aluno escolher o que praticar hoje.
 */

import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Search } from "lucide-react";

import { Badge, Button, Card, PageHeader } from "../components/ui.jsx";
import { LEVADA_CATALOG, LEVADA_STYLES, filterLevadas } from "../data/levadaCatalog.js";
import { getPattern } from "../data/patterns/index.js";
import { LEVELS } from "../domain.js";

const LEVEL_LABELS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level.label]),
);

/** Só mostra níveis que existem de fato no catálogo de levadas. */
const LEVADA_LEVELS = LEVELS.filter((level) =>
  LEVADA_CATALOG.some((levada) => levada.level === level.id),
);

function styleLabel(style) {
  return LEVADA_STYLES.includes(style) ? style : "Outro";
}

export function LevadasScreen({ onOpenLevada, onBack }) {
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState("");
  const [level, setLevel] = useState("");

  const levadas = useMemo(
    () => filterLevadas({ query, style, level }),
    [query, style, level],
  );

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        Biblioteca
      </Button>

      <PageHeader
        eyebrow="Biblioteca"
        title="Levadas"
        subtitle="Padrões rítmicos para praticar com metrônomo, do simples ao avançado."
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
              placeholder="Nome ou estilo (ex.: blues)"
              className="min-h-11 w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-600"
            />
          </div>
        </label>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Estilo
            </span>
            <select
              value={style}
              onChange={(event) => setStyle(event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
            >
              <option value="">Todos</option>
              {LEVADA_STYLES.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Nível
            </span>
            <select
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none"
            >
              <option value="">Todos</option>
              {LEVADA_LEVELS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {levadas.length === 1
            ? "1 levada encontrada"
            : `${levadas.length} levadas encontradas`}
        </p>
      </Card>

      {levadas.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm font-semibold text-slate-300">
            Nenhuma levada com esses filtros.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tente limpar a busca ou escolher outro estilo.
          </p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => {
              setQuery("");
              setStyle("");
              setLevel("");
            }}
          >
            Limpar filtros
          </Button>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {levadas.map((levada) => (
            <button
              key={levada.id}
              type="button"
              onClick={() => onOpenLevada(levada)}
              className="group block w-full rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
            >
              <Card className="flex items-start gap-3 transition group-hover:border-slate-700 group-hover:bg-slate-900">
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-slate-100">
                    {levada.name}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone="amber">{styleLabel(levada.style)}</Badge>
                    <Badge tone="blue">
                      {LEVEL_LABELS[levada.level] ?? levada.level}
                    </Badge>
                    <Badge>{levada.key}</Badge>
                    <Badge>{levada.timeSignature}</Badge>
                    <Badge>
                      {levada.bpmMin}–{levada.bpmMax} BPM
                    </Badge>
                    {levada.patternId && getPattern(levada.patternId) ? (
                      <Badge tone="green">Partitura tocável</Badge>
                    ) : (
                      <Badge tone="slate">Sem partitura tocável</Badge>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {levada.description}
                  </p>
                </div>

                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-600 transition group-hover:text-slate-300" />
              </Card>
            </button>
          ))}
        </div>
      )}

      <p className="mt-4 text-center text-[11px] text-slate-600">
        Catálogo com {LEVADA_CATALOG.length} levadas. As descrições são
        originais do 12 Notas.
      </p>
    </div>
  );
}
