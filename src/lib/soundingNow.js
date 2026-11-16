/**
 * Quais alturas estão soando num instante do padrão.
 *
 * O transporte já veicula a lista de eventos (`patternToEvents`). A vista
 * não precisa agendar timeouts: `soundingNow` responde "quem está soando
agora?" a partir do instante — e é por isso que a tecla acesa acompanha o
 * relógio do som sem nunca atrasar nem ficar presa acesa.
 */

/**
 * @param {Array<{ midi: number, timeSec: number, durSec: number }>} events
 *   Saída de `patternToEvents(pattern, bpm)`.
 * @param {number} timeSec Instante, em segundos.
 * @returns {number[]} Alturas cujo intervalo `[timeSec, timeSec + durSec)`
 *   contém o instante, ordenadas numericamente.
 */
export function soundingNow(events, timeSec) {
  const instante = Number(timeSec);

  if (!Number.isFinite(instante)) return [];

  return [...new Set(
    (Array.isArray(events) ? events : [])
      .filter((evento) => {
        const inicio = Number(evento?.timeSec);
        const dur = Number(evento?.durSec);

        return (
          Number.isFinite(inicio) &&
          Number.isFinite(dur) &&
          inicio <= instante &&
          instante < inicio + dur
        );
      })
      .map((evento) => evento.midi)
      .filter((midi) => Number.isFinite(midi)),
  )].sort((a, b) => a - b);
}
