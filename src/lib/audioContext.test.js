import test from "node:test";
import assert from "node:assert/strict";

import {
  closeAudioContext,
  getAudioContext,
  resetAudioContextForTests,
  resumeAudioContext,
} from "./audioContext.js";

class FakeContext {
  constructor() {
    this.state = "suspended";
    this.closed = false;
  }
  async resume() { this.state = "running"; }
  async close() { this.closed = true; }
}

function comContextoFalso(fn) {
  resetAudioContextForTests();
  const original = globalThis.AudioContext;
  globalThis.AudioContext = FakeContext;
  try { return fn(); } finally {
    globalThis.AudioContext = original;
    resetAudioContextForTests();
  }
}

test("getAudioContext devolve sempre o mesmo contexto", () => {
  comContextoFalso(() => {
    const a = getAudioContext();
    const b = getAudioContext();
    assert.equal(a, b);
    assert.ok(a);
  });
});

test("resumeAudioContext deixa o contexto rodando", async () => {
  await comContextoFalso(async () => {
    const ctx = await resumeAudioContext();
    assert.equal(ctx.state, "running");
  });
});

test("closeAudioContext fecha o contexto", () => {
  comContextoFalso(() => {
    const ctx = getAudioContext();
    closeAudioContext();
    assert.equal(ctx.closed, true);
    assert.equal(getAudioContext(), null);
  });
});

test("sem Web Audio no navegador, devolve null em vez de quebrar", () => {
  resetAudioContextForTests();
  const original = globalThis.AudioContext;
  delete globalThis.AudioContext;
  try {
    assert.equal(getAudioContext(), null);
  } finally {
    globalThis.AudioContext = original;
    resetAudioContextForTests();
  }
});
