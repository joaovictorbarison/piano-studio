/**
 * Notas caindo (motor de partitura — Lote 1).
 *
 * A vista que o aluno lê com o corpo: as notas descem **em cima da tecla**
 * a que pertencem, até a **linha de ataque** (a régua âmbar no rodapé,
 * logo acima do teclado), e somem quando chegam nela.
 *
 * Alinhamento: o eixo horizontal é a **mesma geometria do teclado
 * virtual** (`src/lib/keyboardGeometry.js`) — cada nota é uma coluna na
 * largura da sua tecla branca ou preta. Por isso uma nota branca cai
 * sobre a branca certa e uma preta cai sobre a preta certa.
 *
 * Quem mede o tempo é o transporte: cada barra fica parada na sua
 * coluna e sobe/desce via `bottom`, calculado a cada frame a partir de
 * `elapsedMs`. Sem `requestAnimationFrame` competindo com o áudio.
 *
 * Cores: mão esquerda = azul, mão direita = âmbar. A nota que o checkpoint
 * está esperando ganha um contorno branco.
 */

import { classNames } from "../lib/classNames.js";
import {
  buildKeys,
  geometriaDoTeclado,
} from "../lib/keyboardGeometry.js";
import { noteName } from "../lib/pianoPlayer.js";
import { stepsPerBar } from "../lib/pattern.js";
import { stepTimeSeconds } from "../lib/patternViews.js";

/** Altura mínima de uma barra, em pixels. */
const MIN_BAR_HEIGHT = 14;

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
 *   andou, em milissegundos.
 * @param {number} [props.startMidi] Primeira altura do teclado (alinhada ao
 *   `PianoKeyboard` da tela).
 * @param {number} [props.octaves]
 */
export function FallingNotes({
  pattern,
  bpm,
  notes = [],
  highlight = [],
  onPress,
  height = 220,
  elapsedMs = 0,
  startMidi = 48,
  octaves = 2,
}) {
  // Uma janela de um compasso: é o que o aluno enxerga à frente.
  const janelaMs = stepTimeSeconds(pattern, stepsPerBar(pattern), bpm) * 1000;

  // `elapsedMs` vem do transporte como é — pode ser **negativo** durante o
  // pré-roll de um compasso. Nada de dobra módulo duração: a fórmula da
  // distância é pura e linear, e o fim do padrão se resolve sozinho pelo
  // recorte do container. Antes era dobrado em [0, duração), o que fazia a
  // primeira nota ficar colada à tecla e som e vista saírem de sincronia.
  const decorrido = Number(elapsedMs) || 0;

  // Pixels por milissegundo: quanto mais alta a janela, mais rápido cai.
  const pxPorMs = janelaMs > 0 ? height / janelaMs : 0;

  // A mesma geometria do teclado: cada tecla vira uma coluna.
  const { whiteKeys, blackKeys } = buildKeys(startMidi, octaves);
  const {
    larguraPreta,
    larguraBranca,
    posicaoPreta,
    posicaoBranca,
  } = geometriaDoTeclado(whiteKeys, blackKeys);

  /** @type {Map<number, { left: string, width: string, preta: boolean }>} */
  const lanePorMidi = new Map();

  whiteKeys.forEach((midi, index) => {
    lanePorMidi.set(midi, {
      left: posicaoBranca(index),
      width: `${larguraBranca}%`,
      preta: false,
    });
  });

  blackKeys.forEach(({ midi, whitesBefore }) => {
    lanePorMidi.set(midi, {
      left: posicaoPreta(whitesBefore),
      width: `${larguraPreta}%`,
      preta: true,
    });
  });

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
      style={{ height }}
    >
      {notes.map((note, index) => {
        const lane = lanePorMidi.get(note.midi);

        // Nota fora do teclado: não desenha (o aluno não a tocaria).
        if (!lane) return null;

        const isPending = highlight.includes(note.midi);

        // O quanto falta para a nota soar, em pixels: a barra fica acima da
        // linha de ataque enquanto falta; no instante em que soa, toca a
        // linha; depois some pelo rodapé. `decorrido` é negativo durante o
        // pré-roll — a primeira nota desce desde o topo, em sincronia com
        // o som.
        const distanciaPx = (note.startMs - decorrido) * pxPorMs;

        // A barra tem a altura da duração da nota — nota longa, barra
        // longa, como numa partitura.
        const alturaPx = Math.max(MIN_BAR_HEIGHT, note.durMs * pxPorMs);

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
              "absolute rounded-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
              HAND_CLASSES[note.hand] ?? "bg-slate-500",
              lane.preta && "z-10",
              isPending && "outline outline-2 outline-white",
            )}
            style={{
              left: lane.left,
              width: lane.width,
              bottom: `${distanciaPx}px`,
              height: `${alturaPx}px`,
            }}
          />
        );
      })}

      {/* A linha de ataque: é aqui que a nota toca. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-0.5 bg-amber-500" />
    </div>
  );
}
