import test from "node:test";
import assert from "node:assert/strict";

import {
  connectMicrophone,
  frequenciaParaMidi,
  supportsMicrophoneInput,
} from "./microphoneInput.js";

test("supportsMicrophoneInput devolve boolean", () => {
  assert.equal(typeof supportsMicrophoneInput(), "boolean");
});

test("sem navegador com getUserMedia: connectMicrophone devolve null", async () => {
  const original = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    writable: true,
  });
  try {
    assert.equal(await connectMicrophone({ onNote: () => {} }), null);
  } finally {
    Object.defineProperty(globalThis, "navigator", { value: original, writable: true });
  }
});

test("frequenciaParaMidi(440) === 69 (A4)", () => {
  assert.equal(frequenciaParaMidi(440), 69);
});

test("frequenciaParaMidi(261.63) === 60 (Dó médio C4)", () => {
  assert.equal(frequenciaParaMidi(261.63), 60);
});

test("frequenciaParaMidi(27.5) === 21 (A0, mínimo do piano)", () => {
  assert.equal(frequenciaParaMidi(27.5), 21);
});

test("frequenciaParaMidi(4186.01) === 108 (C8, máximo do piano)", () => {
  assert.equal(frequenciaParaMidi(4186.01), 108);
});
