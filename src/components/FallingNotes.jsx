/**
 * Notas caindo (motor de partitura — Lote 1).
 *
 * A vista que o aluno lê com o corpo: as notas descem em direção à **linha
 * de ataque** (a régua âmbar no rodapé, logo acima do teclado) e somem
 * quando chegam nela.
 *
 * Por que as notas **não** se mexem sozinhas?
 * Porque quem mede o tempo é o transporte. Cada nota fica parada no seu
 * lugar, calculado a partir de `startMs`, e o **container inteiro** é
 * deslocado por `transform` conforme o relógio avança. Menos código, menos
 * drift: nada de `requestAnimationFrame` competindo com o áudio.
 *
 * O eixo horizontal é o tempo ao contrário: a nota que está mais perto da
 * linha de ataque (a próxima a soar) é a que está mais à direita, e as
 * que vêm depois entram pela esquerda. A largura do bloco é proporcional
 * à duração — uma nota longa ocupa mais espaço, como numa partitura.
 *
 * Cores: mão esquerda = azul, mão direita = âmbar. A nota que o checkpoint
 * está esperando ganha um contorno branco.
 */

import { classNames } from "../lib/classNames.js";
import { noteName } from "../lib/pianoPlayer.js";
import { stepsPerBar, totalSteps } from "../lib/pattern.js";
import { stepTimeSeconds } from "../lib/patternViews.js";

/** Largura mínima de uma nota, em pixels — para ela poder ser tocada. */
const MIN_NOTE_WIDTH = 14;

/** Cores das mãos — as mesmas do teclado e da grade. */
const HAND_CLASSES = {
  left: "bg-blue-500",
  right: "bg-amber-500",
};

/** Como chamamos a mão por extenso. */
const HAND_NAMES = {
  left: "mão esquerda",
  right: "mão direita",
};

/**
 * As notas caindo de um padrão.
 *
 * @param {Object} props
 * @param {Object} props.pattern O padrão que está sendo tocado.
 * @param {number} props.bpm O andamento em que as notas caem.
 * @param {Array<{ midi: number, startMs: number, durMs: number, hand: string, step: number }>} props.notes
 *   A saída de `patternToFalling(pattern, bpm)`.
 * @param {number[]} [props.highlight] As alturas do checkpoint pendente.
 * @param {(midi: number) => void} [props.onPress] Toca a nota que caiu.
 * @param {number} [props.height] A altura da vista, em pixels.
 * @param {number} [props.elapsedMs] Quanto tempo o relógio do transporte já
 *   andou, em milissegundos. É o que desloca o container: sem ele a vista
 *   fica parada no começo do padrão.
 */
export function FallingNotes({
  pattern,
  bpm,
  notes = [],
  highlight = [],
  onPress,
  height = 220,
  elapsedMs = 0,
}) {
  // Uma janela de um compasso: é o que o aluno enxerga à frente.
  const janelaMs = stepTimeSeconds(pattern, stepsPerBar(pattern), bpm) * 1000;

  // Quanto tempo dura o padrão inteiro — é por ele que o relógio da volta.
  const duracaoMs =
    stepTimeSeconds(pattern, totalSteps(pattern), bpm) * 1000;

  const decorrido =
    duracaoMs > 0 ? ((elapsedMs % duracaoMs) + duracaoMs) % duracaoMs : 0;

  // Pixels por milissegundo: os dois eixos medem o mesmo tempo, então a
  // nota desce e escorre para a esquerda na mesma velocidade.
  const pxPorMs = janelaMs > 0 ? height / janelaMs : 0;

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
      style={{ height }}
    >
      <div
        className="absolute inset-0"
        style={{
          transform: `translateX(${decorrido * pxPorMs}px) translateY(${decorrido * pxPorMs}px)`,
        }}
      >
        {notes.map((note, index) => {
          const isPending = highlight.includes(note.midi);
          const widthPx = note.durMs * pxPorMs;

          return (
            <button
              key={`${note.startMs}-${note.midi}-${index}`}
              type="button"
              role="button"
              aria-label={`Tocar ${noteName(note.midi)} (${HAND_NAMES[note.hand] ?? note.hand})`}
              onPointerDown={() => onPress?.(note.midi)}
              onKeyDown={(event) => {
                if (event.key !== " " && event.key !== "Enter") return;

                event.preventDefault();
                onPress?.(note.midi);
              }}
              className={classNames(
                "absolute bottom-0 h-3 rounded-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
                HAND_CLASSES[note.hand] ?? "bg-slate-500",
                isPending && "outline outline-2 outline-white",
              )}
              style={{
                // A borda direita da nota fica na linha de ataque; as
                // seguintes entram pela esquerda.
                left: `calc(100% - ${widthPx}px - ${note.startMs * pxPorMs}px)`,
                width: `${widthPx}px`,
                minWidth: MIN_NOTE_WIDTH,
                // A altura cai com o tempo: a nota nasce no topo e chega
                // ao rodapé exatamente quando soa.
                transform: `translateY(${-note.startMs * pxPorMs}px)`,
              }}
            />
          );
        })}
      </div>

      {/* A linha de ataque: é aqui que a nota toca. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-0.5 bg-amber-500" />
    </div>
  );
}
