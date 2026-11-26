import test from "node:test";
import assert from "node:assert/strict";

import { connectMidi, listMidiInputs, supportsWebMidi } from "./midiInput.js";

test("supportsWebMidi devolve boolean", () => {
  assert.equal(typeof supportsWebMidi(), "boolean");
});

test("sem Web MIDI ou sem teclados: nada se conecta, lista vazia", async () => {
  assert.equal(await connectMidi({ onNote: () => {} }), null);
  assert.deepEqual(await listMidiInputs(), []);
});
