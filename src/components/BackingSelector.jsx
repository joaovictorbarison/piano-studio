/**
 * Seletor de acompanhamento do metrônomo (F3).
 *
 * Três escolhas: sem acompanhamento, uma bateria pronta ou uma faixa enviada
 * pelo aluno. O componente só devolve `{ kind, id }`; quem decide o que tocar
 * é o metrônomo.
 */

import { Disc3, ListMusic, VolumeX } from "lucide-react";

import { GROOVES } from "../data/grooveCatalog.js";
import { classNames } from "../lib/classNames.js";

function optionClasses(isActive, extra = "") {
  return classNames(
    "flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 text-left text-xs font-semibold transition",
    isActive
      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
      : "border-slate-800 bg-slate-900/40 text-slate-300 hover:bg-slate-800/60 hover:text-slate-100",
    extra,
  );
}

export function BackingSelector({
  grooves = GROOVES,
  audioTracks = [],
  value,
  onChange,
  disabled = false,
}) {
  const kind = value?.kind ?? "none";
  const selectedId = value?.id ?? null;

  return (
    <fieldset disabled={disabled} className="mt-4">
      <legend className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
        Acompanhamento
      </legend>

      <button
        type="button"
        aria-pressed={kind === "none"}
        onClick={() => onChange({ kind: "none", id: null })}
        className={optionClasses(kind === "none")}
      >
        <VolumeX className="h-4 w-4 shrink-0" />
        Sem acompanhamento
      </button>

      <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        Baterias prontas
      </p>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        {grooves.map((groove) => {
          const isActive = kind === "drum" && selectedId === groove.id;

          return (
            <button
              key={groove.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange({ kind: "drum", id: groove.id })}
              className={optionClasses(isActive)}
            >
              <ListMusic className="h-4 w-4 shrink-0" />
              <span className="truncate">{groove.name}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        Minhas faixas
      </p>
      {audioTracks.length === 0 ? (
        <p className="mt-1.5 rounded-xl border border-dashed border-slate-800 px-3 py-3 text-[11px] text-slate-500">
          Nenhuma faixa enviada ainda.
        </p>
      ) : (
        <div className="mt-1.5 grid grid-cols-1 gap-1.5">
          {audioTracks.map((track) => {
            const isActive = kind === "track" && selectedId === track.id;

            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChange({ kind: "track", id: track.id })}
                className={optionClasses(isActive)}
              >
                <Disc3 className="h-4 w-4 shrink-0" />
                <span className="truncate">{track.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
