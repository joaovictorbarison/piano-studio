/**
 * Notas caindo (motor de partitura — Lote 1).
 *
 * A vista que o aluno lê com o corpo: as notas descem **em cima da tecla**
 * a que pertencem, até a **linha de ataque** — a régua âmbar no rodapé,
 * logo acima do teclado (ou seja, encostada nele) —, e somem quando chegam nela.
 *
 * Alinhamento: o eixo horizontal é a **mesma geometria do teclado
 * virtual** (`src/lib/keyboardGeometry.js`) — cada nota é uma coluna na
 * largura da sua tecla branca ou preta. Por isso uma nota branca cai
 * sobre a branca certa e uma preta cai sobre a preta certa.
 *
 * Quem mede o tempo é o transporte: cada barra fica parada na sua coluna
 * e sobe/desce via `bottom`, calculado a cada frame a partir de
 * `elapsedMs`. Sem `requestAnimationFrame` competindo com o áudio.
 *
 * Cores: mão esquerda = azul, mão direita = âmbar; a barra carrega uma
 * faixa branca fina do lado da mão (esquerda à esquerda na esquerda,
 * direita à direita na direita) — não só pela cor. A nota que o checkpoint
 * está esperando ganha um contorno branco.
 */

import { classNames } from "../lib/classNames.js";
import {
  buildKeysForWhiteCount,
  geometriaDoTeclado,
} from "../lib/keyboardGeometry.js";
import { noteName } from "../lib/pianoPlayer.js";
import { stepsPerBar } from "../lib/pattern.js";
import { stepTimeSeconds } from "../lib/patternViews.js";

/** Altura mínima de uma barra, em pixels. */
const MIN_BAR_HEIGHT = 14;

/** Onde fica a linha de ataque, como fração da altura da janela (0 = topo).
 *  1 = encostada no rodapé, colada à fileira de teclas (pedido do dono). */
const PLAYHEAD_RATIO = 1;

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
 * @param {number|null} [props.highlightStep] O passo do checkpoint pendente
 *   — quando definido, só barras naquele passo (e com altura pendente)
 *   são realçadas. Sem ele, todas as barras com as alturas são realçadas.
 * @param {(midi: number) => void} [props.onPress] Toca a nota que caiu.
 * @param {number} [props.height] A altura da vista, em pixels.
 * @param {number} [props.elapsedMs] Quanto tempo o relógio do transporte já
 *   andou, em milissegundos.
 * @param {number} [props.startMidi] Primeira altura do teclado (alinhada ao
 *   `PianoKeyboard` da tela).
 * @param {number} [props.whiteCount] Quantas teclas brancas o teclado
 *   cobre (alinhado ao `PianoKeyboard` da tela).
 * @param {number} [props.windowSeconds] Quantos segundos de música cabem
 *   acima da linha de ataque (2/4/6; 4 por padrão).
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
  whiteCount = 14,
  windowSeconds = 4,
  highlightStep = null,
  ref,
  style,
}) {
  const janelaMs =
    (Number(windowSeconds) > 0 ? Number(windowSeconds) : 4) * 1000;

  // Quanto da janela fica abaixo da linha de ataque (a zona de pouso).
  const abaixoDoAtaque = height * (1 - PLAYHEAD_RATIO);

  // `elapsedMs` vem do transporte como é — pode ser **negativo** durante o
  // pré-roll de um compasso. Nada de dobra módulo duração: a fórmula da
  // distância é pura e linear, e o fim do padrão se resolve sozinho pelo
  // recorte do container. Antes era dobrado em [0, duração), o que fazia a
  // primeira nota ficar colada à tecla e som e vista saírem de sincronia.
  const decorrido = Number(elapsedMs) || 0;

  // Pixels por milissegundo: toda a faixa acima da linha de ataque é a
  // janela de leitura.
  const pxPorMs = (height * PLAYHEAD_RATIO) / janelaMs;

  // A mesma geometria do teclado: cada tecla vira uma coluna.
  const { whiteKeys, blackKeys } = buildKeysForWhiteCount(startMidi, whiteCount);
  const {
    larguraPreta,
    larguraBranca,
    posicaoPreta,
    posicaoBranca,
  } = geometriaDoTeclado(whiteKeys, blackKeys);

  // Janela de leitura visível: renderiza só o que passou/vem a ser visto
  // (figo pós — não a peça inteira; economiza DOM em partituras longas).
  const notasVisiveis = notes.filter(
    (n) =>
      n.startMs + n.durMs > decorrido - 250 &&
      n.startMs < decorrido + janelaMs + 250,
  );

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
      ref={ref}
      className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
      style={{ height, ...style }}
    >
      {/* Linhas de compasso: 1px, atrás das barras. O recorte do
          container cuida de quem está fora; algumas poucas linhas a mais
          fora da vista são baratas. */}
      {Array.from({ length: pattern.bars }, (_, indice) => indice + 1)
        .map((bar) => {
          const inicioMs =
            stepTimeSeconds(pattern, bar * stepsPerBar(pattern), bpm) * 1000;
          const distanciaPx = (inicioMs - decorrido) * pxPorMs;

          return { bar, distanciaPx };
        })
        .filter(({ distanciaPx }) => distanciaPx > -60 && distanciaPx < height)
        .map(({ bar, distanciaPx }) => (
          <div
            key={bar}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-0 h-px bg-slate-800"
            style={{ bottom: `${abaixoDoAtaque + distanciaPx}px` }}
          />
        ))}

      {notasVisiveis.map((note, index) => {
        const lane = lanePorMidi.get(note.midi);

        // Nota fora do teclado: não desenha (o aluno não a tocaria).
        if (!lane) return null;

        const isPending =
          highlight.includes(note.midi) &&
          (highlightStep === null || note.step === highlightStep);

        // O quanto falta para a nota soar, em pixels: a barra fica acima da
        // linha de ataque enquanto falta; no instante em que soa, toca a
        // linha (e desce abaixo dela); depois some pelo rodapé.
        // `decorrido` é negativo durante o pré-roll — a primeira nota desce
        // desde o topo, em sincronia com o som.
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
              "absolute overflow-hidden rounded-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
              HAND_CLASSES[note.hand] ?? "bg-slate-500",
              isPending
                ? "z-[3] outline outline-2 outline-white"
                : lane.preta
                  ? "z-[2]"
                  : "z-[1]",
            )}
            style={{
              left: lane.left,
              width: lane.width,
              bottom: `${abaixoDoAtaque + distanciaPx}px`,
              height: `${alturaPx}px`,
            }}
          >
            {/* Faixa de mão: 2px na lateral (esquerda = mão esquerda). */}
            {(note.hand === "left" || note.hand === "right") && (
              <span
                aria-hidden="true"
                className={classNames(
                  "absolute top-0 h-full w-[2px] bg-white/55",
                  note.hand === "left" ? "left-0" : "right-0",
                )}
              />
            )}
          </button>
        );
      })}

      {/* A linha de ataque: é aqui que a nota soa. */}
      <div
        className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-amber-500"
        style={{ bottom: `${abaixoDoAtaque}px` }}
      />

      {/* Estado vazio: sem barras, o preto não explica nada. */}
      {notes.length === 0 && (
        <p className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-4 text-center text-sm text-slate-500">
          Esta levada ainda não tem notas para cair.
        </p>
      )}
    </div>
  );
}
