/**
 * Campo harmônico de uma tonalidade (F3).
 *
 * Mostra os sete acordes empilhados sobre a escala e deixa o aluno alternar
 * entre maior e menor natural. Os graus com função tonal mais forte ganham
 * destaque: V e vi no maior; III no menor natural.
 */

import { classNames } from "../lib/classNames.js";

/** Graus destacados por modo (V e relativa menor no maior; relativa maior no menor). */
const FUNCTIONAL_DEGREES = {
  major: new Set([5, 6]),
  minor: new Set([3]),
};

const EXPLANATIONS = {
  major:
    "No campo maior, os graus são I, ii, iii, IV, V, vi, vii°. O vii° é diminuto porque a distância entre o 7º e o 2º grau é menor.",
  minor:
    "No campo menor natural, os graus são i, ii°, III, iv, v, VI, VII. O ii° é diminuto porque a quinta entre o 2º e o 6º grau fica a seis semitons.",
};

const FUNCTIONAL_LEGEND = {
  major: "Em destaque: V (dominante) e vi (relativa menor).",
  minor: "Em destaque: III (relativa maior).",
};

export function HarmonicField({
  field,
  mode,
  onModeChange,
  selectedDegree,
  onSelectDegree,
}) {
  const functional = FUNCTIONAL_DEGREES[mode] ?? FUNCTIONAL_DEGREES.major;

  return (
    <div>
      <div
        role="group"
        aria-label="Modo do campo harmônico"
        className="mb-4 grid grid-cols-2 gap-2"
      >
        <button
          type="button"
          aria-pressed={mode === "major"}
          onClick={() => onModeChange("major")}
          className={classNames(
            "min-h-11 rounded-xl border px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
            mode === "major"
              ? "border-amber-400 bg-amber-500 text-slate-950"
              : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500",
          )}
        >
          Maior
        </button>
        <button
          type="button"
          aria-pressed={mode === "minor"}
          onClick={() => onModeChange("minor")}
          className={classNames(
            "min-h-11 rounded-xl border px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
            mode === "minor"
              ? "border-amber-400 bg-amber-500 text-slate-950"
              : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500",
          )}
        >
          Menor natural
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {field.map((chord) => {
          const selected = chord.degree === selectedDegree;
          const highlighted = functional.has(chord.degree);

          return (
            <button
              key={chord.degree}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectDegree(chord.degree)}
              className={classNames(
                "min-h-11 rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                selected
                  ? "border-amber-400 bg-amber-500/10 ring-1 ring-amber-400/50"
                  : highlighted
                    ? "border-amber-500/40 bg-amber-500/[0.06] hover:border-amber-500/70"
                    : "border-slate-800 bg-slate-950/40 hover:border-slate-600",
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {chord.roman}
                </span>
                <span className="text-[10px] text-slate-500">
                  {chord.quality}
                </span>
              </div>
              <p className="mt-1 text-lg font-bold text-slate-50">
                {chord.symbol}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {chord.notes.join(" · ")}
              </p>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-amber-300/90">
        {FUNCTIONAL_LEGEND[mode] ?? FUNCTIONAL_LEGEND.major}
      </p>

      <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
        <p className="text-xs leading-relaxed text-slate-400">
          {EXPLANATIONS[mode] ?? EXPLANATIONS.major}
        </p>
      </div>
    </div>
  );
}
