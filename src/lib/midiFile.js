/**
 * Parser SMF (Standard MIDI File) — parser próprio, sem dependência nova.
 *
 * Lê `.mid` no formato mais comum (0 e 1), extrai o primeiro tempo, o
 * primeiro compasso e a lista de notas (altura, início/duração, velocity,
 * faixa). Qualquer inconsistência vira `Error` com uma mensagem legível
 * para o aluno — nunca uma tela quebrada.
 *
 * Convenção de tempo: o primeiro `FF 51` vence (o app assume um andamento
 * constante nesta versão — ver spec 2026-11-16-fase-6-midi-design.md §4).
 *
 * O arquivo pessoal não entra no repositório: o parser só consome bytes em
 * memória.
 */

/** Limite de tamanho aceito (o mesmo usado pelo fluxo de seleção). */
export const MIDI_MAX_BYTES = 20 * 1024 * 1024;

const META = 0xff;
const SYSEX = 0xf0;
const ESYM = 0xf7;
const META_END_OF_TRACK = 0x2f;
const META_TEMPO = 0x51;
const META_TIME_SIG = 0x58;

/** Bytes por evento, para status de canal de 8 até 0xE0 (inclusive). */
function dataBytesFor(status) {
  const nibble = (status >>> 4) & 0x0f;

  // Eventos de canal: 8, 9 (note off/on), A (poly aftertouch), B (CC), E (pitch wheel).
  if (
    nibble === 0x08 || nibble === 0x09 ||
    nibble === 0x0a || nibble === 0x0b || nibble === 0x0e
  ) {
    return 2;
  }

  // C (programa) e D (pressão de canal): 1 byte.
  if (nibble === 0x0c || nibble === 0x0d) return 1;

  // Mensagens de sistema.
  if (status === 0xf1 || status === 0xf3) return 1;   // MTC quarter frame / global program change
  if (status === 0xf2) return 2;                      // song position pointer
  if (status === 0xf4 || status === 0xf5 || status === 0xf6) return 0;
  if (status === 0xf8 || status === 0xf9) return 0;
  if (status === 0xfa || status === 0xfb || status === 0xfc) return 0;
  if (status === 0xfd || status === 0xfe) return 0;

  return 0;
}

/**
 * Lê um Variable Length Quantity (até 4 bytes).
 *
 * @param {Uint8Array} bytes
 * @param {number} offset
 * @returns {{ value: number, next: number }}
 */
function readVlq(bytes, offset) {
  let value = 0;
  let index = offset;

  for (let i = 0; i < 4; i += 1) {
    const byte = bytes[index];

    if (byte === undefined) {
      throw new Error("Arquivo MIDI truncado (delta time incompleto).");
    }

    value = (value << 7) | (byte & 0x7f);
    index += 1;

    if ((byte & 0x80) === 0) {
      return { value, next: index };
    }
  }

  throw new Error("Delta time excede 4 bytes.");
}

/**
 * Lê um número de 4 bytes big-endian.
 */
function readUint32(bytes, offset) {
  return (
    ((bytes[offset] | 0) << 24) |
    ((bytes[offset + 1] | 0) << 16) |
    ((bytes[offset + 2] | 0) << 8) |
    (bytes[offset + 3] | 0)
  ) >>> 0;
}

/**
 * Lê um número de 2 bytes big-endian.
 */
function readUint16(bytes, offset) {
  return ((bytes[offset] << 8) | bytes[offset + 1]) & 0xffff;
}

/**
 * Garante que o arquivo é um SMF e não algo disfarçado de .mid.
 *
 * @param {Uint8Array} bytes
 * @returns {void}
 */
function garantirCabecalho(bytes) {
  if (!bytes || bytes.length < 14) {
    throw new Error("Arquivo vazio ou muito pequeno para ser um MIDI.");
  }

  const ascii = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

  if (ascii !== "MThd") {
    throw new Error("Cabeçalho inválido: esperado \"MThd\".");
  }

  const headerSize = readUint32(bytes, 4);
  if (headerSize < 6 || 4 + 4 + headerSize > bytes.length) {
    throw new Error("Cabeçalho de tamanho inválido.");
  }
}

/**
 * Divisão (timing) do cabeçalho.
 *
 * `ticksPerQuarter` = PSB/TPQN; `SMPTE` indica tempo em frames por segundo.
 *
 * @param {number} division
 */
function validarDivision(division) {
  if (division & 0x8000) {
    throw new Error("MIDI SMPTE não é suportado — reencoder como padrão.");
  }
}

/**
 * Lê uma faixa do arquivo.
 *
 * @param {Uint8Array} bytes
 * @param {number} offset
 * @returns {{ events: Array<Object>, next: number, notes: Array<Object> }}
 */
function lerFaixa(bytes, offset) {
  const ascii = String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);

  if (ascii !== "MTrk") {
    throw new Error("Faixa sem \"MTrk\" esperado.");
  }

  const tamanho = readUint32(bytes, offset + 4);
  const inicio = offset + 8;
  const fim = inicio + tamanho;

  if (fim > bytes.length) {
    throw new Error("Faixa truncada.");
  }

  const events = [];
  const notes = [];
  /** Alturas em notas-on aguardando o desligar (fila por altura). */
  const pendentes = new Map();
  let tick = 0;
  let cursor = inicio;
  let ultimoStatus = null;
  let tempoEncontrado = null;
  let compassoEncontrado = null;

  while (cursor < fim) {
    const delta = readVlq(bytes, cursor);
    cursor = delta.next;
    tick += delta.value;

    let status = bytes[cursor];
    cursor += 1;

    // Status 0x80..0xE0 sem bit de status se repete: running status.
    if (status < 0x80 && ultimoStatus !== null) {
      cursor -= 1;
      status = ultimoStatus;
    } else if (status >= 0x80) {
      ultimoStatus = status;
    }

    if (status === SYSEX || status === ESYM) {
      // Sysex: VLQ de tamanho seguido de dados terminados em 0xF7.
      const sysex = readVlq(bytes, cursor);
      cursor = sysex.next + sysex.value;
      if (cursor > bytes.length) {
        throw new Error("Evento sysex truncado.");
      }
      continue;
    }

    if (status === META) {
      const tipo = bytes[cursor];
      cursor += 1;
      const tamanhoMeta = readVlq(bytes, cursor);
      cursor = tamanhoMeta.next;

      if (cursor + tamanhoMeta.value > bytes.length) {
        throw new Error("Evento meta truncado.");
      }

      const dados = Array.from(bytes.slice(cursor, cursor + tamanhoMeta.value));
      cursor += tamanhoMeta.value;

      if (tipo === META_END_OF_TRACK) break;
      if (tipo === META_TEMPO && tempoEncontrado === null) tempoEncontrado = dados;
      if (tipo === META_TIME_SIG && compassoEncontrado === null) compassoEncontrado = dados;
      events.push({ kind: "meta", time: tick, meta: tipo, data: dados });
      continue;
    }

    const esperado = dataBytesFor(status);
    if (esperado === 0) {
      // Mensagens de sistema em tempo real (clock, start/stop/continue,
      // active sensing): o parser não precisa delas — ignora.
      if (status >= 0xf0) continue;

      throw new Error("Status desconhecido no MIDI.");
    }

    const d1 = bytes[cursor];
    cursor += 1;
    const d2 = esperado === 2 ? bytes[cursor] : 0;
    if (esperado === 2) cursor += 1;

    if (d1 > 127 || d2 > 127) {
      throw new Error("Byte de dados fora do intervalo (0–127).");
    }

    if ((status >>> 4) === 0x09 && d2 !== 0) {
      const arr = pendentes.get(d1) ?? [];
      arr.push({ midi: d1, startTick: tick, velocity: d2, channel: status & 0x0f });
      pendentes.set(d1, arr);
      continue;
    }

    if (
      ((status >>> 4) === 0x08) ||
      ((status >>> 4) === 0x09 && d2 === 0)
    ) {
      const arr = pendentes.get(d1);

      if (arr && arr.length > 0) {
        const aberta = arr.shift();
        if (arr.length === 0) {
          pendentes.delete(d1);
        }
        notes.push({
          midi: aberta.midi,
          startTick: aberta.startTick,
          durTick: Math.max(0, tick - aberta.startTick),
          velocity: aberta.velocity,
          track: -1, // preenchido pelo chamador
          channel: aberta.channel,
        });
      }
    }
  }

  // Antes de devolver a faixa, verifica notas-on sem desligar: num SMF
  // válido elas sempre são fechadas (o arquivo está truncado).
  if (pendentes.size > 0) {
    throw new Error("Nota sem note-off na faixa — o arquivo está truncado.");
  }

  return { events, next: fim, notes, tempoEncontrado, compassoEncontrado };
}

/**
 * Lê um arquivo SMF e devolve os eventos em formato pronto para o conversor.
 *
 * @param {Uint8Array} bytes
 * @returns {{
 *   bpm: number|null,
 *   timeSignature: string,
 *   resolution: number,
 *   tracks: Array<{ events: Array<Object> }>,
 *   notes: Array<{ midi: number, startTick: number, durTick: number, velocity: number, track: number }>,
 * }}
 * @throws {Error} quando o SMF é inválido — mensagem pronta para mostrar ao aluno
 */
export function parseSmf(bytes) {
  if (!bytes || !(bytes instanceof Uint8Array)) {
    bytes = new Uint8Array(bytes ?? []);
  }

  if (bytes.length > MIDI_MAX_BYTES) {
    throw new Error(
      "O arquivo passa de 20 MB. Escolha um MIDI menor.",
    );
  }

  garantirCabecalho(bytes);

  const formato = readUint16(bytes, 8);
  if (formato !== 0 && formato !== 1) {
    throw new Error(
      `MIDI de formato ${formato} não é suportado (formato 0 e 1 apenas).`,
    );
  }

  const ntracks = readUint16(bytes, 10);
  if (ntracks < 1) {
    throw new Error("MIDI sem faixas.");
  }

  const division = readUint16(bytes, 12);
  validarDivision(division);

  const tracks = [];
  const notes = [];
  let cursor = 14;
  let tempoBytes = null;
  let compassoBytes = null;

  for (let indice = 0; indice < ntracks; indice += 1) {
    const faixa = lerFaixa(bytes, cursor);

    const marcador = { events: faixa.events };
    tracks.push(marcador);

    for (const nota of faixa.notes) {
      nota.track = indice;
      notes.push(nota);
    }

    tempoBytes ??= faixa.tempoEncontrado;
    compassoBytes ??= faixa.compassoEncontrado;

    cursor = faixa.next;
  }

  let bpm = null;
  if (tempoBytes && tempoBytes.length >= 3) {
    const micro = (tempoBytes[0] << 16) | (tempoBytes[1] << 8) | tempoBytes[2];
    bpm = Math.max(1, Math.round(60_000_000 / micro));
  }

  let timeSignature = "4/4";
  if (compassoBytes && compassoBytes.length >= 2) {
    const numerador = compassoBytes[0];
    const denominador = 2 ** compassoBytes[1];
    timeSignature = `${numerador}/${denominador}`;
  }

  return { bpm, timeSignature, resolution: division, tracks, notes };
}
