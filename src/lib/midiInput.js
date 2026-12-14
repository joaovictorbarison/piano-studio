/**
 * Input MIDI por Web MIDI (F6-06) — teclado MIDI USB conectado ao aparelho.
 *
 * O navegador mede os teclados e exige permissão (`requestMidiAccess`); o
 * app não abre nenhum dispositivo ele mesmo. A regra deste módulo:
 * **nunca lança** — sem Web MIDI, permissão negada, teclado fechado ou
 * permissão revogada depois são todos "sem conexão" (silêncio), nunca tela
 * quebrada.
 */

/** Máscara dos tipos de mensagem MIDI relevantes. */
export const TIPO_NOTA_ON = 0x90; // 1001nnnn — note-on
export const TIPO_NOTA_OFF = 0x80; // 1000nnnn — note-off (velocidade 0 também significa note-off)

/**
 * `true` quando o navegador suporta a Web MIDI (gecko e chromium com flag).
 *
 * @returns {boolean}
 */
export function supportsWebMidi() {
  return (
    typeof navigator === "object" &&
    typeof navigator.requestMidiAccess === "function"
  );
}

/**
 * Lista os teclados MIDI de entrada que o usuário já autorizou.
 *
 * @returns {Promise<Array<{ id: string, name: string }>>}
 */
export async function listMidiInputs() {
  if (!supportsWebMidi()) return [];

  try {
    const access = await navigator.requestMidiAccess();
    return Array.from(access.inputs ?? []).map((input) => ({
      id: input.id,
      name: input.name || "(teclado MIDI)",
    }));
  } catch {
    return [];
  }
}

/**
 * Conecta no teclado MIDI de entrada e repassa os eventos para as callbacks.
 *
 * @param {{ onNote?: ({ midi: number, velocity: number }) => void,
 *           onNoteOff?: ({ midi: number, velocity: number }) => void,
 *           inputIndex?: number }} [options]
 * @returns {Promise<(() => void) | null>} Retorna uma função de
 *          desconecta; `null` quando não pode se conectar.
 */
export async function connectMidi({
  onNote = null,
  onNoteOff = null,
  inputIndex = 0,
} = {}) {
  if (!supportsWebMidi()) return null;

  let access;
  try {
    access = await navigator.requestMidiAccess();
  } catch {
    return null;
  }

  const inputs = Array.from(access.inputs.values());
  const input = inputs[Number(inputIndex) || 0];
  if (!input) return null;

  const onMidimessage = (event) => {
    const data = event.data;
    if (!Array.isArray(data) || data.length < 2) return;

    const status = data[0];
    const midi = data[1];
    if (!Number.isInteger(midi)) return;

    const tipo = status & 0xf0;
    const velocity = data[2] ?? 0;

    // Nota On com velocidade 0 é equivalente a Note Off (especificação MIDI).
    if (tipo === TIPO_NOTA_ON && velocity === 0) {
      onNoteOff?.({ midi, velocity: 0 });
    } else if (tipo === TIPO_NOTA_ON) {
      onNote?.({ midi, velocity });
    } else if (tipo === TIPO_NOTA_OFF) {
      onNoteOff?.({ midi, velocity });
    }
  };

  input.addEventListener("midimessage", onMidimessage);

  return () => {
    input.removeEventListener("midimessage", onMidimessage);
  };
}
