/**
 * Roda do ciclo das quintas (F3).
 *
 * A roda é feita de botões de verdade, posicionados em círculo com
 * trigonometria simples. Só o botão selecionado entra na ordem de tabulação;
 * as setas andam pelo ciclo, como manda o padrão de "roving tabindex".
 *
 * Abaixo de 360 px a roda não cabe: nesse caso mostramos uma grade de chips
 * com as mesmas tonalidades, para nenhuma informação desaparecer.
 */

import { useRef } from "react";

import { classNames } from "../lib/classNames.js";

const RADIUS = 128;

/** Converte graus em radianos. */
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

export function CircleOfFifths({ positions, selectedIndex, onSelect }) {
  const buttonRefs = useRef([]);
  const selected = positions[selectedIndex] ?? positions[0];

  if (!selected) return null;

  function moveTo(index) {
    onSelect(index);
    buttonRefs.current[index]?.focus();
  }

  function handleKeyDown(event) {
    const total = positions.length;
    let nextIndex = null;

    if (event.key === "ArrowRight") nextIndex = (selectedIndex + 1) % total;
    else if (event.key === "ArrowLeft")
      nextIndex = (selectedIndex - 1 + total) % total;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = total - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      moveTo(nextIndex);
    }
  }

  return (
    <div>
      <div
        role="group"
        aria-label="Ciclo das quintas"
        onKeyDown={handleKeyDown}
        className="relative mx-auto hidden h-80 w-80 min-[360px]:block"
      >
        {positions.map((position, index) => {
          const angle = toRadians(-90 + index * (360 / positions.length));
          const x = Math.cos(angle) * RADIUS;
          const y = Math.sin(angle) * RADIUS;
          const active = index === selectedIndex;

          return (
            <button
              key={position.id}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              type="button"
              tabIndex={active ? 0 : -1}
              aria-pressed={active}
              aria-label={`${position.majorLabel} maior, relativa ${position.minorLabel} menor`}
              onClick={() => onSelect(index)}
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: "translate(-50%, -50%)",
              }}
              className={classNames(
                "absolute flex h-12 w-12 flex-col items-center justify-center rounded-full border text-center leading-none transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                active
                  ? "border-amber-400 bg-amber-500 text-slate-950"
                  : "border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500",
              )}
            >
              <span className="text-[11px] font-bold">{position.majorLabel}</span>
              <span
                className={classNames(
                  "mt-1 text-[9px] font-semibold",
                  active ? "text-slate-900/80" : "text-slate-400",
                )}
              >
                {position.minorLabel}
              </span>
            </button>
          );
        })}

        <div className="pointer-events-none absolute left-1/2 top-1/2 w-32 -translate-x-1/2 -translate-y-1/2 text-center">
          <p className="text-xl font-bold text-slate-50">
            {selected.majorLabel}
          </p>
          <p className="text-[11px] text-slate-400">
            relativa {selected.minorLabel}
          </p>
          <p className="mt-1 text-[10px] leading-tight text-amber-300">
            {selected.accidentalLabel}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 min-[360px]:hidden">
        {positions.map((position, index) => {
          const active = index === selectedIndex;

          return (
            <button
              key={position.id}
              type="button"
              aria-pressed={active}
              aria-label={`${position.majorLabel} maior, relativa ${position.minorLabel} menor`}
              onClick={() => onSelect(index)}
              className={classNames(
                "flex min-h-11 flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center leading-none transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                active
                  ? "border-amber-400 bg-amber-500 text-slate-950"
                  : "border-slate-700 bg-slate-900 text-slate-200",
              )}
            >
              <span className="text-[11px] font-bold">{position.majorLabel}</span>
              <span
                className={classNames(
                  "mt-1 text-[9px] font-semibold",
                  active ? "text-slate-900/80" : "text-slate-400",
                )}
              >
                {position.minorLabel}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
        No sentido horário cada passo sobe uma quinta; no anti-horário, sobe uma
        quarta.
      </p>
    </div>
  );
}
