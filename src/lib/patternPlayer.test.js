import test from "node:test";
import assert from "node:assert/strict";

import { advanceCheckpoint, createPatternTransport, matchCheckpoint } from "./patternPlayer.js";

const PADRAO = {
  id: "lev-teste",
  title: "Bossa 1",
  level: "intermediario",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 120,
  stepsPerBeat: 4,
  bars: 1,
  voices: [
    { hand: "left", notes: [{ step: 0, dur: 4, midi: 48 }] },
    { hand: "right", notes: [{ step: 2, dur: 2, midi: [60, 64, 67] }] },
  ],
  chords: [{ step: 0, dur: 4, symbol: "Cmaj7" }],
};

const CHECKPOINTS = [
  { step: 0, midis: [60, 64, 67] },
  { step: 4, midis: [65] },
];

test("matchCheckpoint só completa quando todas as alturas foram tocadas", () => {
  const cp = { step: 0, midis: [60, 64, 67] };
  assert.equal(matchCheckpoint(cp, new Set()).complete, false);
  assert.equal(matchCheckpoint(cp, new Set([60])).complete, false);
  assert.deepEqual(matchCheckpoint(cp, new Set([60])).missing, [64, 67]);
  assert.equal(matchCheckpoint(cp, new Set([60, 64, 67])).complete, true);
});

test("matchCheckpoint ignora notas que não pedidas", () => {
  const cp = { step: 0, midis: [60, 64] };
  const r = matchCheckpoint(cp, new Set([60, 64, 72, 55]));
  assert.equal(r.complete, true);
  assert.deepEqual(r.missing, []);
});

test("acorde com altura repetida casa uma vez só", () => {
  const cp = { step: 0, midis: [60, 60, 64] };
  const r = matchCheckpoint(cp, new Set([60]));
  assert.deepEqual(r.missing, [64]);
  assert.equal(matchCheckpoint(cp, new Set([60, 64])).complete, true);
});

test("toque antecipado não conta para o checkpoint", () => {
  // index 1 = o transporte está esperando o SEGUNDO checkpoint.
  const antes = { checkpoints: CHECKPOINTS, index: 1, played: new Set() };
  const r = advanceCheckpoint(antes, 60);
  assert.equal(r.played.size, 0);
  assert.equal(r.complete, false);
  assert.equal(r.index, 1);
});

test("toque errado não completa o checkpoint nem avança o índice", () => {
  const r = advanceCheckpoint({ checkpoints: CHECKPOINTS, index: 0, played: new Set() }, 72);
  assert.equal(r.complete, false);
  assert.equal(r.index, 0);
  assert.deepEqual(r.missing, [60, 64, 67]);
});

test("completar o checkpoint avança o índice e limpa as alturas tocadas", () => {
  let estado = { checkpoints: CHECKPOINTS, index: 0, played: new Set() };
  for (const midi of [60, 64, 67]) {
    estado = advanceCheckpoint(estado, midi);
  }
  assert.equal(estado.index, 1);
  assert.equal(estado.played.size, 0);
  assert.deepEqual(estado.missing, [65]);
});

test("tocar todos os checkpoints termina o padrão", () => {
  let estado = { checkpoints: CHECKPOINTS, index: 0, played: new Set() };
  for (const midi of [60, 64, 67, 65]) {
    estado = advanceCheckpoint(estado, midi);
  }
  assert.equal(estado.index, CHECKPOINTS.length);
  assert.equal(estado.complete, true);
});

class FakeContext {
  constructor() {
    this._t = 0;
    this.cliques = [];
    this.destination = {};
  }
  get currentTime() {
    return this._t;
  }
  advance(sec) {
    this._t += sec;
  }
  async resume() {}
  createOscillator() {
    const cliques = this.cliques;
    return {
      type: "",
      frequency: {
        setValueAtTime(freq, time) {
          cliques.push({ freq, start: time });
        },
      },
      connect: () => {},
      start: (time) => {
        const clique = cliques.at(-1);
        if (clique) clique.tocado = time;
      },
      stop: () => {},
      onended: null,
    };
  }
  createGain() {
    return {
      gain: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
    };
  }
}

test("o transporte agenda as notas e respeita o BPM", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  // Pré-roll de um compasso (4/4 a 120 bpm = 2 s): nada soa antes disso.
  transporte.tick();
  assert.equal(tocadas.length, 0);

  ctx.advance(2.1);
  transporte.tick();

  assert.ok(tocadas.length > 0);
  assert.equal(transporte.getState().bpm, 120);
});

test("há um compasso de silêncio no começo (elapsedMs negativo, nenhuma nota agendada)", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi) => tocadas.push(midi),
  });
  transporte.start();
  transporte.tick();

  assert.equal(tocadas.length, 0);
  // O pré-roll de um compasso aparece como tempo negativo.
  assert.ok(transporte.getState().elapsedMs < 0);
});

test("mudar o BPM no meio não reinicia o padrão nem duplica o clique", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  transporte.tick();
  const antes = tocadas.length;
  const passoAntes = transporte.getState().step;

  transporte.setBpm(60);
  ctx.advance(0.5);
  transporte.tick();

  assert.equal(transporte.getState().bpm, 60);
  assert.equal(transporte.getState().step, passoAntes);
  // Nenhum evento antigo é reagendado: só entram os ainda não tocados.
  const repetidos = tocadas.filter((t) => t.when < 0);
  assert.equal(repetidos.length, 0);
  assert.ok(tocadas.length >= antes);
});

test("o pré-roll agenda um clique por tempo do compasso, com acento no 1", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();

  // PADRAO é 4/4, 120 bpm → um tempo por 0,5 s; cliques em 0, 0.5, 1.0, 1.5.
  const cliques = ctx.cliques;
  assert.equal(cliques.length, 4);
  assert.equal(cliques[0].freq, 1320);
  assert.equal(cliques[1].freq, 880);
  assert.equal(cliques[2].freq, 880);
  assert.equal(cliques[3].freq, 880);
  assert.deepEqual(
    cliques.map((clique) => clique.tocado),
    [0, 0.5, 1.0, 1.5],
  );
});

test("no modo espera o transporte para no checkpoint", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  // Durante o pré-roll (um compasso de silêncio) o relógio ainda corre;
  // terminado ele, o transporte para no primeiro checkpoint.
  ctx.advance(2.5);
  transporte.tick();
  const estado = transporte.getState();
  assert.equal(estado.status, "paused");
  assert.ok(estado.pending.length > 0);
});

test("o toque do aluno sempre soa, mesmo fora do checkpoint", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  transporte.pressMidi(72);
  assert.equal(tocadas.length, 1);
  assert.equal(tocadas[0].midi, 72);
  assert.equal(tocadas[0].when, 0);
});

test("pressMidi silencioso não toca de volta a nota do aluno (entrada por microfone)", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  transporte.pressMidi(72, { silencioso: true });
  assert.equal(tocadas.length, 0, "não deve tocar a nota de volta");
});

test("no modo espera a nota certa fecha o checkpoint e o padrão continua", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  ctx.advance(2.5);
  transporte.tick();
  assert.equal(transporte.getState().status, "paused");
  assert.deepEqual(transporte.getState().pending, [48]);

  const r = transporte.pressMidi(48);
  assert.equal(r.complete, true);
  assert.equal(transporte.getState().status, "running");
  assert.equal(transporte.getState().checkpointIndex, 1);
});

test("elapsedMs avança com o relógio de áudio enquanto roda", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  // Passa pelo pré-roll de um compasso; o relógio anda quando o padrão
  // começa a soar.
  ctx.advance(2.1);
  transporte.tick();

  const antes = transporte.getState().elapsedMs;
  assert.ok(antes >= 0);

  ctx.advance(0.1);
  transporte.tick();
  const depois = transporte.getState().elapsedMs;

  assert.ok(depois > antes);
});

test("elapsedMs fica congelado enquanto o transporte está pausado", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  ctx.advance(2.5);
  transporte.tick();

  assert.equal(transporte.getState().status, "paused");
  const congelado = transporte.getState().elapsedMs;

  ctx.advance(2);
  transporte.tick();
  assert.equal(transporte.getState().elapsedMs, congelado);
});

test("elapsedMs continua de onde parou após retomar o checkpoint", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  ctx.advance(2.5);
  transporte.tick();
  assert.equal(transporte.getState().status, "paused");
  const antes = transporte.getState().elapsedMs;

  // Fecha o checkpoint: o transporte retoma.
  transporte.pressMidi(48);
  assert.equal(transporte.getState().status, "running");
  const depoisRetomada = transporte.getState().elapsedMs;
  assert.ok(depoisRetomada >= antes);

  ctx.advance(0.3);
  transporte.tick();
  assert.ok(transporte.getState().elapsedMs > depoisRetomada);
});

test("elapsedMs é zero parado e finalizado", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: () => {},
  });

  // Parado (idle): zero.
  assert.equal(transporte.getState().elapsedMs, 0);

  // Rodando e finalizado: zero de novo.
  transporte.start();
  ctx.advance(100);
  transporte.tick();
  assert.equal(transporte.getState().status, "finished");
  assert.equal(transporte.getState().elapsedMs, 0);
});

test("nota errada não pune: ela soa e o checkpoint continua esperando", () => {
  const ctx = new FakeContext();
  const tocadas = [];
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  ctx.advance(2.5);
  transporte.tick();

  const r = transporte.pressMidi(72);
  assert.equal(r.complete, false);
  assert.equal(tocadas.at(-1).midi, 72);
  assert.equal(transporte.getState().status, "paused");
  assert.deepEqual(transporte.getState().pending, [48]);
});

test("toque adiantado não conta: o checkpoint continua esperando", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  // O aluno toca antes de o transporte chegar no checkpoint (o pré-roll
  // silencioso ainda está rolando, ou está no checkpoint sem fechar): soa,
  // mas não conta.
  transporte.pressMidi(48);

  ctx.advance(2.5);
  transporte.tick();

  assert.equal(transporte.getState().status, "paused");
  assert.deepEqual(transporte.getState().pending, [48]);
});

test("setLoop normaliza passos desordenados e aceita limpeza", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({ pattern: PADRAO, bpm: 120, context: ctx });
  assert.equal(typeof transporte.setLoop, "function");
  transporte.setLoop(6, 2); // passos trocados — não pode quebrar
  transporte.setLoop(2, 4);
  transporte.setLoop(2, 2); // iguais — loop não ativo, mas sem quebrar
  transporte.setLoop(null, null);
  transporte.setLoop(3, 1);
});

test("sem loop definido, o transporte termina depois da duração", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  for (let i = 0; i < 200; i += 1) {
    ctx.advance(0.1);
    transporte.tick();
  }
  assert.equal(transporte.getState().status, "finished");
});

test("loop de trecho: passado o fim do trecho, o transporte reâncora e não termina", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  transporte.setLoop(2, 4);
  // Roda por várias voltas do trecho — bem além do fim do padrão sem loop.
  for (let i = 0; i < 200; i += 1) {
    ctx.advance(0.1);
    transporte.tick();
  }
  const estado = transporte.getState();
  assert.equal(estado.status, "running");
  // A duração do trecho é o pouco pequeno (steps 2 a 4) — o decorrido
  // fica na ordem dos segundos, não num elapso de além do fim.
  assert.ok(estado.elapsedMs < 4000, `elapsedMs ${estado.elapsedMs}`);
});

test("loop de trecho: antes de passar do fim, o transporte termina normalmente sem loop", () => {
  const ctx = new FakeContext();
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "play",
    context: ctx,
    playNote: () => {},
  });
  transporte.start();
  for (let i = 0; i < 200; i += 1) {
    ctx.advance(0.1);
    transporte.tick();
  }
  assert.equal(transporte.getState().status, "finished");
});

test("no modo espera o app não toca a nota do checkpoint", () => {
  const ctx = new FakeContext();
  const tocadas = []; // cada som que saiu: { midi, when }
  const transporte = createPatternTransport({
    pattern: PADRAO,
    bpm: 120,
    mode: "wait",
    context: ctx,
    playNote: (midi, opts) => tocadas.push({ midi, when: opts.when }),
  });
  transporte.start();
  // Pré-roll de um compasso; depois o transporte para no primeiro checkpoint
  // (passo 0, midi 48 no PADRAO).
  ctx.advance(2.5);
  transporte.tick();

  const estado = transporte.getState();
  assert.equal(estado.status, "paused");
  assert.ok(estado.pending.includes(48), "pending contém a altura do checkpoint");

  // No checkpoint só o aluno toca: o app NÃO toca a nota do checkpoint
  // automaticamente no modo espera. (Nada soou automático antes deste ponto
  // sem aluno.)
  assert.ok(!tocadas.some((t) => t.midi === 48), "midi do checkpoint não soou automaticamente");

  // Nota errada: soa, não completa, transporte segue pausado no checkpoint.
  const rErrada = transporte.pressMidi(72);
  assert.equal(rErrada.complete, false, "nota errada não completa");
  assert.equal(tocadas.at(-1).midi, 72, "pressMidi errada soa");
  assert.equal(tocadas.at(-1).when, 0);
  assert.equal(transporte.getState().status, "paused", "nota errada mantém o checkpoint esperando");
  assert.deepEqual(transporte.getState().pending, [48]);

  // Nota certa: soa, completa o checkpoint e retoma (retomar).
  const rCerta = transporte.pressMidi(48);
  assert.equal(rCerta.complete, true, "nota certa completa o checkpoint");
  assert.equal(tocadas.at(-1).midi, 48, "pressMidi certa soa");
  assert.equal(tocadas.at(-1).when, 0);
  assert.equal(transporte.getState().status, "running", "checkpoint completo retoma");
  assert.equal(transporte.getState().checkpointIndex, 1);
});
