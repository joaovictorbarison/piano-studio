import test from "node:test";
import assert from "node:assert/strict";

import { parseSmf } from "./midiFile.js";

/** Número de delta-time codificado em VLQ (até 4 bytes). */
function vlq(value) {
  const bytes = [];
  let v = value >>> 0;
  do {
    bytes.unshift(v & 0x7f);
    v = v >>> 7;
  } while (v > 0);

  return bytes.map((b, index) => (index < bytes.length - 1 ? b | 0x80 : b));
}

/** Uma faixa SMF válida, montada de eventos crus. */
function track(events) {
  const corpo = [];
  for (const event of events) {
    corpo.push(...vlq(event.delta ?? 0));
    corpo.push(...event.bytes);
  }

  // O tamanho da faixa é um uint32 de 4 bytes (não VLQ).
  const length = corpo.length;
  const payload = [0x4d, 0x54, 0x72, 0x6b,
    (length >>> 24) & 0xff, (length >>> 16) & 0xff, (length >>> 8) & 0xff, length & 0xff,
    ...corpo];
  return payload;
}

/** O cabeçalho MThd. */
function header(format, ntracks, division) {
  return [
    0x4d, 0x54, 0x68, 0x64, // "MThd"
    0x00, 0x00, 0x00, 0x06, // tamanho
    (format >> 8) & 0xff, format & 0xff,
    (ntracks >> 8) & 0xff, ntracks & 0xff,
    (division >> 8) & 0xff, division & 0xff,
  ];
}

/** Nota on: status 0x90 (canal 0). */
const noteOn = (delta, midi, vel) => ({ delta, bytes: [0x90, midi, vel] });
/** Nota off: status 0x80. */
const noteOff = (delta, midi, vel = 64) => ({ delta, bytes: [0x80, midi, vel] });
/** Meta: 0xFF com tipo. */
const meta = (delta, tipo, dados) => ({
  delta,
  bytes: [0xff, tipo, dados.length, ...dados],
});

/** Fim de faixa obrigatório. */
const endOfTrack = { delta: 0, bytes: [0xff, 0x2f, 0x00] };

/** Um SMF Format 0 pronto. */
function smfFormat0(trackEvents, { tempo = 600000, timeSignature = null } = {}) {
  const eventos = [];
  if (tempo) eventos.push(meta(0, 0x51, [
    (tempo >>> 16) & 0xff,
    (tempo >>> 8) & 0xff,
    tempo & 0xff,
  ]));
  if (timeSignature) eventos.push(meta(0, 0x58, timeSignature));
  eventos.push(...trackEvents, endOfTrack);

  return new Uint8Array([
    ...header(0, 1, 0x0070),
    ...track(eventos),
  ]);
}

test("Format 0: extrai tempo, notas e compasso padrão 4/4", () => {
  const bytes = smfFormat0([
    noteOn(0, 60, 100),
    noteOff(240, 60),
    noteOn(0, 64, 100),
    noteOff(240, 64),
    noteOn(0, 67, 100),
    noteOff(240, 67),
    noteOn(0, 72, 100),
    noteOff(960, 72),
  ]);

  const parsed = parseSmf(bytes);

  assert.equal(parsed.bpm, 100);
  assert.equal(parsed.timeSignature, "4/4");
  assert.equal(parsed.resolution, 0x0070);
  assert.equal(parsed.tracks.length, 1);
  assert.deepEqual(
    parsed.notes.map((n) => n.midi),
    [60, 64, 67, 72],
  );
  for (const note of parsed.notes) {
    assert.ok(note.durTick > 0);
    assert.equal(note.track, 0);
  }
});

test("Format 1: duas faixas, notas com a trilha certa", () => {
  const t1 = track([
    meta(0, 0x51, [0x07, 0xa1, 0x20]),
    noteOn(0, 48, 90),
    noteOff(480, 48),
    endOfTrack,
  ]);
  const t2 = track([
    noteOn(0, 72, 90),
    noteOff(480, 72),
    endOfTrack,
  ]);

  const bytes = new Uint8Array([
    ...header(1, 2, 0x0070),
    ...t1,
    ...t2,
  ]);
  const parsed = parseSmf(bytes);

  assert.equal(parsed.tracks.length, 2);
  assert.deepEqual(
    parsed.notes.map((n) => ({ midi: n.midi, track: n.track })),
    [
      { midi: 48, track: 0 },
      { midi: 72, track: 1 },
    ],
  );
});

test("cabeçalho ausente/inválido lança Error com mensagem", () => {
  assert.throws(() => parseSmf(new Uint8Array([0, 1, 2, 3])), /SMF|MIDI|MThd|inválido/i);
});

test("Format 2 lança erro claro", () => {
  const bytes = new Uint8Array([...header(2, 1, 0x0070), ...track([endOfTrack])]);
  assert.throws(() => parseSmf(bytes), /[Ff]ormat|Format/);
});

test("SMPTE (resolution com bit 15) lança erro claro", () => {
  const bytes = new Uint8Array([
    ...header(0, 1, 0x8000 | 0x10),
    ...track([endOfTrack]),
  ]);
  assert.throws(() => parseSmf(bytes), /SMPTE/i);
});

test("arquivo maior que 20 MB lança erro claro", () => {
  const bytes = new Uint8Array(20 * 1024 * 1024 + 1).fill(0);
  bytes.set([0x4d, 0x54, 0x68, 0x64], 0);
  assert.throws(() => parseSmf(bytes), /20 ?MB/i);
});

test("nota sem note-off é rejeitada com mensagem clara", () => {
  const bytes = new Uint8Array([
    ...header(0, 1, 0x0070),
    ...track([noteOn(0, 60, 100), endOfTrack]),
  ]);

  assert.throws(() => parseSmf(bytes), /note-off|truncado/);
});

test("byte de dados maior que 127 lança erro claro", () => {
  const bytes = new Uint8Array([
    ...header(0, 1, 0x0070),
    ...track([{ delta: 0, bytes: [0x90, 200, 100] }, endOfTrack]),
  ]);

  assert.throws(() => parseSmf(bytes), /0–127|0-127/);
});

test("mudança de programa em outro canal (0xC1) não é confundida com 2 bytes", () => {
  const bytes = new Uint8Array([
    ...header(0, 1, 0x0070),
    ...track([
      meta(0, 0x51, [0x07, 0xa1, 0x20]),
      noteOn(0, 60, 100),
      { delta: 0, bytes: [0xc1, 19] }, // program change, channel 2: 1 byte
      noteOff(240, 60),
      endOfTrack,
    ]),
  ]);

  const parsed = parseSmf(bytes);
  assert.equal(parsed.notes.length, 1);
});

test("pitch wheel (0xE1) é lido como 2 bytes, não como 3", () => {
  const bytes = new Uint8Array([
    ...header(0, 1, 0x0070),
    ...track([
      meta(0, 0x51, [0x07, 0xa1, 0x20]),
      noteOn(0, 60, 100),
      noteOff(240, 60),
      { delta: 0, bytes: [0xe1, 0x7f, 0x00] }, // pitch wheel
      endOfTrack,
    ]),
  ]);

  const parsed = parseSmf(bytes);
  assert.equal(parsed.notes.length, 1);
});

test("mensagem de sistema em tempo real (0xF8) é ignorada", () => {
  const bytes = new Uint8Array([
    ...header(0, 1, 0x0070),
    ...track([
      meta(0, 0x51, [0x07, 0xa1, 0x20]),
      noteOn(0, 60, 100),
      { delta: 0, bytes: [0xf8] }, // clock
      noteOff(240, 60),
      endOfTrack,
    ]),
  ]);

  const parsed = parseSmf(bytes);
  assert.equal(parsed.notes.length, 1);
});

test("meta 0x58 com 3/4 vira timeSignature 3/4", () => {
  const bytes = smfFormat0(
    [noteOn(0, 60, 90), noteOff(240, 60)],
    { timeSignature: [3, 2, 24, 8] },
  );

  const parsed = parseSmf(bytes);
  assert.equal(parsed.timeSignature, "3/4");
});
