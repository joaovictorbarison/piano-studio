import test from "node:test";
import assert from "node:assert/strict";

import {
  connectMidi,
  listMidiInputs,
  supportsWebMidi,
  TIPO_NOTA_ON,
  TIPO_NOTA_OFF,
} from "./midiInput.js";

test("supportsWebMidi devolve boolean", () => {
  assert.equal(typeof supportsWebMidi(), "boolean");
});

test("sem Web MIDI ou sem teclados: nada se conecta, lista vazia", async () => {
  assert.equal(await connectMidi({ onNote: () => {} }), null);
  assert.deepEqual(await listMidiInputs(), []);
});

test("TIPO_NOTA_ON é 0x90 e TIPO_NOTA_OFF é 0x80 (especificação MIDI)", () => {
  assert.equal(TIPO_NOTA_ON, 0x90);
  assert.equal(TIPO_NOTA_OFF, 0x80);
});

test("mensagem malformada (array vazio, 1 byte, não-array) não lança", async () => {
  Object.defineProperty(globalThis, "navigator", {
    value: {
      requestMidiAccess: async () => ({
        inputs: new Map([
          [
            "1",
            {
              id: "1",
              name: "Teclado Teste",
              addEventListener: () => {},
              removeEventListener: () => {},
              dispatchEvent: () => true,
            },
          ],
        ]),
      }),
    },
    writable: true,
  });

  await connectMidi({ onNote: () => {} });
  const input = (await navigator.requestMidiAccess()).inputs.get("1");

  // Estes não devem lançar:
  input.dispatchEvent(new MessageEvent("midimessage", { data: [] }));
  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90] }));
  input.dispatchEvent(new MessageEvent("midimessage", { data: null }));
});

test("desconectar interrompe a escuta de mensagens MIDI", async () => {
  let onNoteChamado = 0;

  let midiListeners = [];

  Object.defineProperty(globalThis, "navigator", {
    value: {
      requestMidiAccess: async () => ({
        inputs: new Map([
          [
            "1",
            {
              id: "1",
              name: "Teclado Teste",
              addEventListener: (type, listener) => {
                if (type === "midimessage") midiListeners.push(listener);
              },
              removeEventListener: (type, listener) => {
                if (type === "midimessage") {
                  const idx = midiListeners.indexOf(listener);
                  if (idx >= 0) midiListeners.splice(idx, 1);
                }
              },
              dispatchEvent: (event) => {
                for (const listener of midiListeners) {
                  listener(event);
                }
                return true;
              },
            },
          ],
        ]),
      }),
    },
    writable: true,
  });

  const desconectar = await connectMidi({
    onNote: () => {
      onNoteChamado += 1;
    },
  });

  const input = (await navigator.requestMidiAccess()).inputs.get("1");
  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90, 60, 100] }));
  assert.equal(onNoteChamado, 1);

  desconectar();

  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90, 61, 100] }));
  assert.equal(onNoteChamado, 1, "não deve chamar onNote após desconectar");
});

test("sem Web MIDI: connectMidi devolve null e supportsWebMidi devolve false", async () => {
  const originalNav = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    writable: true,
  });
  try {
    assert.equal(supportsWebMidi(), false);
    const result = await connectMidi({ onNote: () => {} });
    assert.equal(result, null);
  } finally {
    Object.defineProperty(globalThis, "navigator", {
      value: originalNav,
      writable: true,
    });
  }
});

test("Note On com velocidade 0 dispara onNoteOff (especificação MIDI)", async () => {
  let onNoteCalled = 0;
  let onNoteOffCalled = 0;
  let recebidoMidi = null;

  let midiListeners = [];

  Object.defineProperty(globalThis, "navigator", {
    value: {
      requestMidiAccess: async () => ({
        inputs: new Map([
          [
            "1",
            {
              id: "1",
              name: "Teclado Teste",
              addEventListener: (type, listener) => {
                if (type === "midimessage") midiListeners.push(listener);
              },
              removeEventListener: () => {},
              dispatchEvent: (event) => {
                for (const listener of midiListeners) {
                  listener(event);
                }
                return true;
              },
            },
          ],
        ]),
      }),
    },
    writable: true,
  });

  await connectMidi({
    onNote: ({ midi }) => {
      onNoteCalled += 1;
      recebidoMidi = midi;
    },
    onNoteOff: ({ midi }) => {
      onNoteOffCalled += 1;
      recebidoMidi = midi;
    },
  });

  const input = (await navigator.requestMidiAccess()).inputs.get("1");
  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90, 60, 0] }));

  assert.equal(onNoteCalled, 0, "não deve chamar onNote com velocidade 0");
  assert.equal(onNoteOffCalled, 1, "deve chamar onNoteOff");
  assert.equal(recebidoMidi, 60);
});
