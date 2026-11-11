/**
 * Estrelas de domínio de um assunto (0 a 5).
 *
 * O componente é só visual: as estrelas são decorativas e o rótulo acessível
 * diz o número exato, para leitores de tela não precisarem contar ícones.
 */

import { Star } from "lucide-react";

import { classNames } from "../../lib/classNames.js";

const SIZES = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export function QuizStars({ stars = 0, size = "sm", className = "" }) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(stars) || 0)));
  const iconSize = SIZES[size] ?? SIZES.sm;

  return (
    <span
      role="img"
      aria-label={`${filled} de 5 estrelas`}
      className={classNames("inline-flex items-center gap-0.5", className)}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={classNames(
            iconSize,
            index < filled
              ? "fill-amber-400 text-amber-400"
              : "fill-transparent text-slate-700",
          )}
        />
      ))}
    </span>
  );
}
