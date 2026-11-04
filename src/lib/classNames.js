/**
 * Junta classes CSS condicionais.
 *
 * Exemplo: classNames("base", active && "ativo") → "base ativo"
 * Isso evita concatenações confusas com espaços sobrando.
 */
export function classNames(...values) {
  return values.filter(Boolean).join(" ");
}
