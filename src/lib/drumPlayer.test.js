import test from "node:test";
import assert from "node:assert/strict";

import { buildBeatEvents, DrumPlayer } from "./drumPlayer.js";

test("buildBeatEvents devolve arquivos do kit e deslocamentos pequenos", () => {
  const events = buildBeatEvents({
    grooveId: "rock-backbeat",
    barIndex: 0,
    beatIndex: 1,
    kit: "stick",
  });

  assert.ok(events.length > 0);
  for (const event of events) {
    assert.match(event.file, /^\/?audio\/drums\/stick\//);
    assert.ok(Math.abs(event.offsetSec) <= 0.004);
    assert.ok(event.vel > 0 && event.vel <= 1);
    assert.ok(event.playbackRate >= 0.95 && event.playbackRate <= 1.05);
  }
});

/**
 * Contexto de áudio mínimo: registra os ganhos criados para conferir o volume
 * aplicado em cada batida agendada.
 */
function createFakeContext() {
  const gains = [];

  return {
    gains,
    currentTime: 0,
    destination: {},
    createBufferSource: () => ({
      buffer: null,
      playbackRate: { value: 1 },
      connect: () => {},
      start: () => {},
      stop: () => {},
      onended: null,
    }),
    createGain: () => {
      const gain = { gain: { value: 0 }, connect: () => {} };
      gains.push(gain);
      return gain;
    },
  };
}

test("setVolume muda o volume das próximas batidas agendadas", () => {
  const context = createFakeContext();
  const player = new DrumPlayer({
    context,
    kit: "stick",
    grooveId: "rock-backbeat",
    volume: 1,
  });

  const events = buildBeatEvents({
    grooveId: "rock-backbeat",
    barIndex: 0,
    beatIndex: 1,
    kit: "stick",
  });
  player.buffers = new Map(events.map((event) => [event.file, { id: event.file }]));

  player.scheduleBeat(1, 1, 0.5, 1);
  const loud = context.gains.map((gain) => gain.gain.value);
  assert.ok(loud.length > 0);
  assert.ok(loud.every((value) => value > 0));

  player.setVolume(0.2);
  context.gains.length = 0;
  player.scheduleBeat(2, 1, 0.5, 1);

  const quiet = context.gains.map((gain) => gain.gain.value);
  const total = (values) => values.reduce((sum, value) => sum + value, 0);

  // O novo volume escala todas as batidas agendadas depois do ajuste.
  assert.ok(quiet.length > 0);
  assert.ok(quiet.every((value) => value > 0 && value <= 1));
  assert.ok(Math.abs(total(quiet) - total(loud) * 0.2) < 1e-9);
});
