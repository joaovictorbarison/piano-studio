/**
 * Testes da saída de áudio do piano sem estouro (`pianoOutput`).
 *
 * `node:test` roda no Node, sem Web Audio real: usamos um contexto falso
 * que registra os nós criados e as conexões, provando a topologia
 * `input → DynamicsCompressorNode → masterGain(≤1) → destination`, o
 * clamp de volume e a persistência em `localStorage`.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_PIANO_VOLUME,
  clampPianoVolume,
  disposePianoOutput,
  getPianoOutput,
  getPianoVolume,
  resetPianoOutputForTests,
  setPianoVolume,
} from "./pianoOutput.js";

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

function makeParam(value) {
  return {
    value,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  };
}

function makeNode(kind, gainValue) {
  return {
    kind,
    connections: [],
    gain: makeParam(gainValue ?? 1),
    connect(target) {
      this.connections.push(target);
    },
    disconnect() {
      this.connections = [];
    },
  };
}

function makeCompressor() {
  const node = makeNode("compressor", 1);
  node.threshold = makeParam(-24);
  node.knee = makeParam(30);
  node.ratio = makeParam(12);
  node.attack = makeParam(0.003);
  node.release = makeParam(0.25);
  return node;
}

/** Contexto de áudio falso que registra os nós criados. */
function makeCtx({ compressor = true, gain = true } = {}) {
  const destination = makeNode("destination", 1);
  const nodes = [];

  return {
    destination,
    nodes,
    createGain: gain
      ? () => {
          const node = makeNode("gain", 1);
          nodes.push(node);
          return node;
        }
      : undefined,
    createDynamicsCompressor: compressor
      ? () => {
          const node = makeCompressor();
          nodes.push(node);
          return node;
        }
      : undefined,
  };
}

/** Instala um `localStorage` falso e devolve o `Map` por trás. */
function withFakeStorage(fn) {
  const store = new Map();
  const fake = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: fake,
  });

  try {
    return fn(store);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
}

function setup(fn) {
  return withFakeStorage((store) => {
    resetPianoOutputForTests();
    try {
      return fn(store);
    } finally {
      resetPianoOutputForTests();
    }
  });
}

// ---------------------------------------------------------------------------
// Topologia da cadeia
// ---------------------------------------------------------------------------

test("pianoOutput monta input → DynamicsCompressorNode → masterGain → destination", () => {
  setup(() => {
    const ctx = makeCtx();
    const input = getPianoOutput(ctx);

    assert.ok(input, "devolve o input");
    assert.equal(input.kind, "gain");

    const compressor = ctx.nodes.find((n) => n.kind === "compressor");
    assert.ok(compressor, "cria DynamicsCompressorNode");

    // Cadeia: input → compressor → master → destination.
    assert.deepEqual(input.connections, [compressor]);

    const master = compressor.connections[0];
    assert.ok(master, "compressor conecta em master");
    assert.equal(master.kind, "gain");
    assert.deepEqual(master.connections, [ctx.destination]);

    // O input NÃO vai direto no destination.
    assert.ok(!input.connections.includes(ctx.destination));
  });
});

test("pianoOutput é por contexto: mesmo ctx reusa, ctx novo tem cadeia própria", () => {
  setup(() => {
    const ctxA = makeCtx();
    const ctxB = makeCtx();

    const inputA1 = getPianoOutput(ctxA);
    const inputA2 = getPianoOutput(ctxA);
    const inputB = getPianoOutput(ctxB);

    assert.equal(inputA1, inputA2, "mesmo ctx → mesmo input");
    assert.notEqual(inputA1, inputB, "ctx diferente → input diferente");
    // Não recria a cadeia no mesmo contexto.
    assert.equal(ctxA.nodes.filter((n) => n.kind === "compressor").length, 1);
  });
});

test("masterGain nunca fica acima de 1", () => {
  setup(() => {
    const ctx = makeCtx();
    const input = getPianoOutput(ctx);
    const master = input.connections[0].connections[0];

    assert.ok(master.gain.value <= 1, `master=${master.gain.value}`);
    assert.ok(master.gain.value > 0, "nunca silencia total");

    setPianoVolume(99);
    assert.ok(master.gain.value <= 1);
    assert.equal(master.gain.value, 1);

    setPianoVolume(-5);
    assert.ok(master.gain.value >= 0);
  });
});

test("sem DynamicsCompressorNode, não quebra: conecta input → master → destination", () => {
  setup(() => {
    const ctx = makeCtx({ compressor: false });
    const input = getPianoOutput(ctx);

    assert.ok(input);
    const master = input.connections[0];
    assert.equal(master.kind, "gain");
    assert.deepEqual(master.connections, [ctx.destination]);
  });
});

test("sem Web Audio (nem createGain), devolve destination sem lançar — nunca silencia total", () => {
  setup(() => {
    const ctx = { destination: makeNode("destination", 1) };
    let input;
    assert.doesNotThrow(() => {
      input = getPianoOutput(ctx);
    });
    // O caminho de som continua: quem conecta conecta no destination.
    assert.ok(input === ctx.destination || (input && typeof input.connect === "function"));
  });
});

test("disposePianoOutput desmonta a cadeia e permite recriar", () => {
  setup(() => {
    const ctx = makeCtx();
    const before = getPianoOutput(ctx);

    disposePianoOutput(ctx);

    const after = getPianoOutput(ctx);
    assert.notEqual(before, after);
    assert.equal(ctx.nodes.filter((n) => n.kind === "compressor").length, 2);
  });
});

// ---------------------------------------------------------------------------
// Volume: setPianoVolume / getPianoVolume, clamp + persistência
// ---------------------------------------------------------------------------

test("clampPianoVolume mantém 0..1 e sanitiza valores inválidos", () => {
  assert.equal(clampPianoVolume(0.5), 0.5);
  assert.equal(clampPianoVolume(0), 0);
  assert.equal(clampPianoVolume(1), 1);
  assert.equal(clampPianoVolume(2), 1);
  assert.equal(clampPianoVolume(-1), 0);
  assert.equal(clampPianoVolume(NaN), DEFAULT_PIANO_VOLUME);
  assert.equal(clampPianoVolume(Infinity), DEFAULT_PIANO_VOLUME);
  assert.equal(clampPianoVolume(undefined), DEFAULT_PIANO_VOLUME);
  assert.equal(clampPianoVolume("0.3"), 0.3);
});

test("volume padrão é conservador: >0 e ≤1, nunca silencia total", () => {
  setup(() => {
    const volume = getPianoVolume();
    assert.ok(volume > 0, `volume=${volume}`);
    assert.ok(volume <= 1);
    assert.equal(volume, DEFAULT_PIANO_VOLUME);
  });
});

test("setPianoVolume clampa 0..1, sanitiza, persiste localStorage; getPianoVolume lê", () => {
  setup((store) => {
    assert.equal(setPianoVolume(0.42), 0.42);
    assert.equal(getPianoVolume(), 0.42);

    // Persistido em localStorage.
    const persisted = [...store.values()].map(Number);
    assert.ok(persisted.some((n) => Math.abs(n - 0.42) < 1e-9), `persistido: ${[...store.values()]}`);

    // Clamp.
    assert.equal(setPianoVolume(5), 1);
    assert.equal(getPianoVolume(), 1);
    assert.equal(setPianoVolume(-3), 0);
    assert.equal(getPianoVolume(), 0);

    // Volta ao conservador após sanitização de valor inválido.
    assert.equal(setPianoVolume(NaN), DEFAULT_PIANO_VOLUME);
    assert.equal(getPianoVolume(), DEFAULT_PIANO_VOLUME);
  });
});

test("getPianoVolume relê localStorage persistido numa sessão nova", () => {
  withFakeStorage((store) => {
    // Descobre a chave pela escrita de uma sessão anterior.
    resetPianoOutputForTests();
    setPianoVolume(0.33);
    const entries = [...store.entries()];
    assert.ok(entries.length >= 1, "escreveu algo no storage");

    // Nova sessão: só o storage sobrevive.
    resetPianoOutputForTests();
    assert.equal(getPianoVolume(), 0.33);
    resetPianoOutputForTests();
  });
});

test("localStorage corrompido não silencia total nem quebra: volta ao padrão conservador", () => {
  withFakeStorage((store) => {
    resetPianoOutputForTests();

    // Descobre a chave usada.
    setPianoVolume(0.5);
    const [key] = [...store.keys()];
    assert.ok(key, "há chave de persistência");

    resetPianoOutputForTests();
    store.set(key, "não-é-número");
    assert.equal(getPianoVolume(), DEFAULT_PIANO_VOLUME);

    resetPianoOutputForTests();
    store.set(key, "999");
    assert.equal(getPianoVolume(), 1, "clampa ao máximo");

    resetPianoOutputForTests();
    store.set(key, "-4");
    assert.ok(getPianoVolume() >= 0);

    resetPianoOutputForTests();
  });
});

test("setPianoVolume sem localStorage não quebra e ainda aplica no masterGain", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: undefined });

  try {
    resetPianoOutputForTests();
    const ctx = makeCtx();
    const input = getPianoOutput(ctx);
    const master = input.connections[0].connections[0];

    assert.doesNotThrow(() => setPianoVolume(0.5));
    assert.equal(getPianoVolume(), 0.5);
    assert.equal(master.gain.value, 0.5, "masterGain atualizado mesmo sem storage");
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
    resetPianoOutputForTests();
  }
});

test("setPianoVolume atualiza o masterGain de todos os contextos já conectados", () => {
  setup(() => {
    const ctxA = makeCtx();
    const ctxB = makeCtx();
    const inputA = getPianoOutput(ctxA);
    const inputB = getPianoOutput(ctxB);
    const masterA = inputA.connections[0].connections[0];
    const masterB = inputB.connections[0].connections[0];

    setPianoVolume(0.25);

    assert.equal(masterA.gain.value, 0.25);
    assert.equal(masterB.gain.value, 0.25);
  });
});

// ---------------------------------------------------------------------------
// Fix-loop: parsing numérico estrito (não `Number()` cru)
//   só números finitos ou strings numéricas não-vazias; `null`, `undefined`,
//   `""`, `" "`, `false`, `true`, `[]`, `{}`, `NaN`, `±Infinity`, lixo →
//   padrão seguro, NUNCA `0` acidental (nunca silencia total).
//   `0` explícito continua mudo por escolha.
// ---------------------------------------------------------------------------

const INVALIDOS = [null, undefined, "", " ", "\t", false, true, [], {}, [0], ["0"], NaN, Infinity, -Infinity, "não-é-número", "0x", " "];

test("clampPianoVolume rejeita não-números/vazios → padrão conservador, não 0 acidental", () => {
  setup(() => {
    for (const bad of INVALIDOS) {
      assert.equal(clampPianoVolume(bad), DEFAULT_PIANO_VOLUME, `clampPianoVolume(${JSON.stringify(bad)})`);
    }
  });
});

test("clampPianoVolume aceita números finitos e strings numéricas não-vazias; 0 explícito→0", () => {
  setup(() => {
    assert.equal(clampPianoVolume(0), 0);
    assert.equal(clampPianoVolume("0"), 0);
    assert.equal(clampPianoVolume(0.5), 0.5);
    assert.equal(clampPianoVolume("0.5"), 0.5);
    assert.equal(clampPianoVolume(" 0.5 "), 0.5);
    assert.equal(clampPianoVolume(1), 1);
    assert.equal(clampPianoVolume("1"), 1);
    assert.equal(clampPianoVolume(2), 1, "clampa ao máximo");
    assert.equal(clampPianoVolume("2"), 1, "string numérica clampa ao máximo");
    assert.equal(clampPianoVolume(-1), 0);
    assert.equal(clampPianoVolume("-1"), 0);
  });
});

test("setPianoVolume rejeita não-números/vazios → padrão; NÃO silencia; 0 explícito→mudo", () => {
  setup(() => {
    for (const bad of INVALIDOS) {
      assert.equal(setPianoVolume(bad), DEFAULT_PIANO_VOLUME, `setPianoVolume(${JSON.stringify(bad)})`);
      assert.equal(getPianoVolume(), DEFAULT_PIANO_VOLUME, `getPianoVolume após ${JSON.stringify(bad)}`);
    }
    assert.equal(setPianoVolume(0), 0, "0 explícito silencia por escolha");
    assert.equal(getPianoVolume(), 0);
    assert.equal(setPianoVolume("0"), 0, "string numérica '0' explícita");
    assert.equal(setPianoVolume("0.5"), 0.5, "string numérica não-vazia aceita");
    assert.equal(setPianoVolume("não"), DEFAULT_PIANO_VOLUME);
    assert.equal(setPianoVolume(""), DEFAULT_PIANO_VOLUME);
    assert.equal(setPianoVolume(" "), DEFAULT_PIANO_VOLUME);
    assert.equal(setPianoVolume(null), DEFAULT_PIANO_VOLUME);
    assert.equal(setPianoVolume(false), DEFAULT_PIANO_VOLUME);
  });
});

test("readPersistedVolume (via getPianoVolume): storage só aceita string numérica não-vazia; resto→padrão", () => {
  withFakeStorage((store) => {
    // usa a chave real
    setPianoVolume(0.5);
    const [key] = [...store.keys()];
    assert.ok(key);

    const cases = [
      ["", DEFAULT_PIANO_VOLUME],
      [" ", DEFAULT_PIANO_VOLUME],
      ["não", DEFAULT_PIANO_VOLUME],
      ["Infinity", DEFAULT_PIANO_VOLUME],
      ["NaN", DEFAULT_PIANO_VOLUME],
      ["false", DEFAULT_PIANO_VOLUME],
      ["null", DEFAULT_PIANO_VOLUME],
      ["0", 0],
      ["0.5", 0.5],
      ["1", 1],
      ["2", 1],
    ];

    for (const [raw, expected] of cases) {
      resetPianoOutputForTests();
      store.clear();
      store.set(key, raw);
      assert.equal(getPianoVolume(), expected, `raw=${JSON.stringify(raw)}`);
    }
    resetPianoOutputForTests();
  });
});

test("getPianoOutput nunca lança mesmo se `ctx.destination` (getter) explode", () => {
  setup(() => {
    const evil = {
      createGain() { throw new Error("nope"); },
    };
    Object.defineProperty(evil, "destination", { get() { throw new Error("boom"); } });

    let input;
    assert.doesNotThrow(() => { input = getPianoOutput(evil); });
    // sem destination seguro → null OU algo conectável; nunca lança
    assert.ok(input === null || typeof input.connect === "function" || input === undefined);
  });
});
