/**
 * Teste de fumaça (SSR) da tela PartituraScreen — módulo MIDI.
 *
 * Trava o contrato do teclado virtual sem teto de largura:
 * - o `Card` do teclado é `w-full`;
 * - o `PianoKeyboard` é `w-full` + `flex-1`, sem `max-width`;
 * - o contêiner interno do teclado é `min-w-0 flex-1`;
 * - nada de `max-w-5xl` no módulo MIDI (o `max-w-5xl` da partitura
 *   completa em tela cheia NÃO é o teclado e só renderiza quando aberto);
 * - `marginLeft/width` do `estiloCaindo` e a geometria `keyboardGeometry`
 *   seguem alinhando notas caindo ↔ teclado.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

function bundleAndRun(entry) {
  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-partitura-"));

  try {
    const entryPath = join(dir, "entry.cjs");
    writeFileSync(entryPath, entry);
    const bundlePath = join(dir, "bundle.cjs");

    execFileSync(
      "npx",
      [
        "esbuild",
        entryPath,
        "--bundle",
        "--platform=node",
        "--format=cjs",
        "--jsx=automatic",
        "--jsx-import-source=react",
        `--outfile=${bundlePath}`,
      ],
      { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
    );

    return execFileSync(process.execPath, [bundlePath], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const PATTERN = {
  id: "teste-midi",
  title: "Teste MIDI",
  description: "Padrão mínimo para SSR.",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 90,
  stepsPerBeat: 4,
  bars: 1,
  swing: 0,
  grooveId: null,
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 2, midi: [60], vel: 1, accent: false, every: null, tie: null, notation: null },
        { step: 2, dur: 2, midi: [62, 64], vel: 1, accent: false, every: null, tie: null, notation: null },
      ],
    },
    {
      hand: "left",
      notes: [
        { step: 0, dur: 4, midi: [48], vel: 1, accent: false, every: null, tie: null, notation: null },
      ],
    },
  ],
  chords: [],
  tags: [],
};

const HIGH_PATTERN = {
  ...PATTERN,
  id: "teste-midi-agudo",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 4, midi: [107], vel: 1, accent: false, every: null, tie: null, notation: null },
      ],
    },
  ],
  chords: [],
};

/** Peça estreita (cabe em 14 brancas): C4..F4. */
const PIECE_PATTERN = {
  ...PATTERN,
  id: "teste-midi-ancora",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 1, midi: [60], vel: 1, accent: false, every: null, tie: null, notation: null },
        { step: 1, dur: 1, midi: [62], vel: 1, accent: false, every: null, tie: null, notation: null },
        { step: 2, dur: 1, midi: [64], vel: 1, accent: false, every: null, tie: null, notation: null },
        { step: 3, dur: 1, midi: [65], vel: 1, accent: false, every: null, tie: null, notation: null },
      ],
    },
  ],
  chords: [],
};

/** Peça mais larga que a janela mínima: C4..C6. */
const WIDE_PATTERN = {
  ...PATTERN,
  id: "teste-midi-largo",
  voices: [
    {
      hand: "right",
      notes: [
        { step: 0, dur: 2, midi: [60], vel: 1, accent: false, every: null, tie: null, notation: null },
        { step: 2, dur: 2, midi: [72], vel: 1, accent: false, every: null, tie: null, notation: null },
        { step: 4, dur: 2, midi: [84], vel: 1, accent: false, every: null, tie: null, notation: null },
      ],
    },
  ],
  chords: [],
};

/**
 * Os `aria-label` das teclas brancas renderizadas, na ordem.
 *
 * O SSR não mede largura: a janela é a mínima (14 brancas). As brancas são
 * identificadas por `min-h-24`, exclusivo delas no teclado.
 *
 * @param {string} html
 * @returns {string[]}
 */
function brancasDoTeclado(html) {
  const keyboardIndex = html.indexOf('aria-label="Teclado virtual"');
  assert.ok(keyboardIndex >= 0, "PianoKeyboard renderiza");

  const keyboardHtml = html.slice(keyboardIndex);
  const tags = keyboardHtml.match(/<button[^>]*>/g) ?? [];

  return tags
    .filter((tag) => /\bmin-h-24\b/.test(tag))
    .map((tag) => tag.match(/aria-label="([^"]+)"/)?.[1]);
}

test("SSR PartituraScreen: módulo MIDI sem teto de largura; teclado w-full flex-1 min-w-0; sem max-w-5xl no teclado", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  // Teclado virtual presente.
  const keyboardMarker = 'aria-label="Teclado virtual"';
  assert.ok(html.includes(keyboardMarker), "PianoKeyboard renderiza");

  // Nenhum teto de largura no módulo MIDI renderizado em SSR.
  assert.ok(!html.includes("max-w-5xl"), "nenhum max-w-5xl no módulo MIDI em SSR");

  // Extrai o HTML do teclado virtual e checa contrato de largura.
  const keyboardIndex = html.indexOf(keyboardMarker);
  const keyboardTag = html.slice(html.lastIndexOf("<", keyboardIndex), html.indexOf(">", keyboardIndex));
  assert.ok(/\bw-full\b/.test(keyboardTag), `PianoKeyboard w-full: ${keyboardTag}`);
  assert.ok(/\bflex-1\b/.test(keyboardTag), `PianoKeyboard flex-1: ${keyboardTag}`);
  assert.ok(!/\bmax-w-/.test(keyboardTag), `PianoKeyboard sem max-width: ${keyboardTag}`);
  assert.ok(!/max-width/.test(keyboardTag), `PianoKeyboard sem max-width inline: ${keyboardTag}`);

  // Contêiner interno do teclado: min-w-0 flex-1.
  const innerKeyboardParent = html.slice(Math.max(0, keyboardIndex - 400), keyboardIndex);
  assert.ok(
    /min-w-0\s+flex-1/.test(innerKeyboardParent) || /flex-1\s+min-w-0/.test(innerKeyboardParent),
    `contêiner min-w-0 flex-1 antes do teclado: ...${innerKeyboardParent.slice(-200)}`,
  );

  // Card do teclado é w-full.
  assert.ok(html.includes("min-h-[420px]"), "Card do teclado renderiza");
  const cardIndex = html.indexOf("min-h-[420px]");
  const cardTag = html.slice(html.lastIndexOf("<", cardIndex), html.indexOf(">", cardIndex));
  assert.ok(/\bw-full\b/.test(cardTag), `Card do teclado w-full: ${cardTag}`);
  assert.ok(!/\bmax-w-/.test(cardTag), `Card do teclado sem max-width: ${cardTag}`);
});

test("SSR PartituraScreen: fileira de brancas w-full; teclas flex-1; pretas posicionadas por keyboardGeometry", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const keyboardIndex = html.indexOf('aria-label="Teclado virtual"');
  const keyboardEnd = html.indexOf("</div></div></div>", keyboardIndex);
  const keyboardHtml = html.slice(keyboardIndex, keyboardEnd === -1 ? undefined : keyboardEnd + 32);

  // Fileira de brancas w-full.
  assert.ok(/relative flex w-full/.test(keyboardHtml), `fileira de brancas w-full: ${keyboardHtml.slice(0, 300)}`);

  // Teclas brancas flex-1.
  assert.ok(/\bflex-1\b/.test(keyboardHtml), "teclas brancas flex-1");

  // Teclas pretas: left/width via % de keyboardGeometry (não px fixo, não max-width).
  const blackMatch = keyboardHtml.match(/left:\s*calc\([^)]*%[^)]*\)|left:\s*[\d.]+%/);
  assert.ok(blackMatch, `preta posicionada por keyboardGeometry: ${keyboardHtml.slice(0, 800)}`);
});

test("SSR PartituraScreen: controle de volume do piano slider 0–100%", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  // Grupo de volume do piano (só o piano; não afeta metrônomo/trilha/bateria).
  assert.ok(html.includes('aria-label="Volume do piano"'), "grupo de volume do piano");
  assert.ok(html.includes('aria-label="Volume do piano em porcentagem"'), "slider de volume");

  const sliderIndex = html.indexOf('aria-label="Volume do piano em porcentagem"');
  const sliderTag = html.slice(html.lastIndexOf("<", sliderIndex), html.indexOf(">", sliderIndex));
  assert.ok(/\bmin="0"/.test(sliderTag), `min=0: ${sliderTag}`);
  assert.ok(/\bmax="100"/.test(sliderTag), `max=100: ${sliderTag}`);
  assert.ok(/\btype="range"/.test(sliderTag), `range: ${sliderTag}`);
  // Valor inicial conservador renderizado em %, nunca NaN.
  assert.ok(/value="\d+"/.test(sliderTag), `value numérico: ${sliderTag}`);
  assert.ok(!/NaN/.test(sliderTag), `sem NaN: ${sliderTag}`);
});

test("SSR módulo MIDI: apresentável — sem placeholder, loading, vazio, 44 px e status coerente", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen, rotuloDoStatus, alturasSoando } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { FallingNotes } = require(${JSON.stringify(join(ROOT, "src/components/FallingNotes.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));
const fallingHtml = renderToString(React.createElement(FallingNotes, {
  pattern,
  bpm: 90,
  notes: [],
}));

const eventos = [
  { midi: 60, timeSec: 0, durSec: 1 },
  { midi: 64, timeSec: 0, durSec: 1 },
  { midi: 67, timeSec: 1, durSec: 1 },
];

process.stdout.write(JSON.stringify({
  html,
  fallingHtml,
  play: rotuloDoStatus("paused", "play"),
  wait: rotuloDoStatus("paused", "wait"),
  idle: rotuloDoStatus("idle", "wait"),
  soandoPausa: alturasSoando(eventos, 200, { mode: "wait", status: "paused", pending: [60, 64] }),
  soandoOuvir: alturasSoando(eventos, 200, { mode: "play", status: "running", pending: [] }),
  soandoSemPendente: alturasSoando(eventos, 1200, { mode: "wait", status: "paused", pending: [] }),
  soandoComPendente: alturasSoando(eventos, 1200, { mode: "wait", status: "paused", pending: [67] }),
}));
`;

  const data = JSON.parse(bundleAndRun(entry));

  // Nada de "em breve", "soon", TODO/FIXME ou texto de preenchimento no módulo.
  assert.ok(
    !/\b(em breve|soon|TODO|FIXME|lorem ipsum)\b/i.test(data.html),
    "módulo MIDI sem placeholder/em breve/soon/TODO",
  );

  // Estado de carregamento da partitura (fonte VexFlow) visível, não um vazio mudo.
  assert.ok(data.html.includes("Carregando partitura"), "loading da partitura");

  // Alvos de toque de 44 px nos controles pequenos de BPM e zoom.
  const tagFor = (html, marker) => {
    const i = html.indexOf(marker);
    assert.ok(i >= 0, `controle presente: ${marker}`);
    return html.slice(html.lastIndexOf("<", i), html.indexOf(">", i));
  };
  for (const label of [
    "Diminuir andamento em 1 BPM",
    "Aumentar andamento em 1 BPM",
    "Diminuir a janela de leitura",
    "Aumentar a janela de leitura",
  ]) {
    const tag = tagFor(data.html, `aria-label="${label}"`);
    assert.ok(/\bh-11\b/.test(tag) && /\bw-11\b/.test(tag), `${label} com 44 px: ${tag}`);
  }

  // Sliders (BPM e volume) com área de toque de 44 px.
  for (const label of ["Andamento em BPM", "Volume do piano em porcentagem"]) {
    const tag = tagFor(data.html, `aria-label="${label}"`);
    assert.ok(/\bh-11\b/.test(tag), `${label} com 44 px de altura: ${tag}`);
  }

  // Estado vazio das notas caindo (sem barras muda).
  assert.ok(
    data.fallingHtml.includes("ainda não tem notas para cair"),
    "estado vazio das notas caindo",
  );

  // A fileira de Loop quebra linha em telas estreitas (390 px) em vez de
  // estourar a largura da página.
  const loopIndex = data.html.indexOf('aria-label="Loop de trecho"');
  assert.ok(loopIndex >= 0, "grupo de loop presente");
  const loopTag = data.html.slice(data.html.lastIndexOf("<", loopIndex), data.html.indexOf(">", loopIndex));
  assert.ok(/\bflex-wrap\b/.test(loopTag), `loop com flex-wrap: ${loopTag}`);
  assert.ok(/\bmax-w-full\b/.test(loopTag), `loop com max-w-full: ${loopTag}`);

  // "Pausado" no modo Ouvir; "Esperando a sua nota" só no modo Esperar.
  assert.equal(data.play, "Pausado");
  assert.equal(data.wait, "Esperando a sua nota");
  assert.equal(data.idle, "Pronto para começar");

  // No modo Esperar pausado, a nota do checkpoint não aparece como "soando":
  // quem toca é o aluno (Opção Y). Fora da pausa, a lista é a do soundingNow.
  assert.deepEqual(data.soandoPausa, [], "checkpoint não soa no teclado");
  assert.deepEqual(data.soandoOuvir, [60, 64], "modo Ouvir acende o que soa");
  assert.deepEqual(data.soandoSemPendente, [67], "sem pendente, a nota soa");
  assert.deepEqual(data.soandoComPendente, [], "pendente não aparece como soando");
});

test("SSR PianoKeyboard: whiteCount define exatamente o número de teclas brancas", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PianoKeyboard } = require(${JSON.stringify(join(ROOT, "src/components/PianoKeyboard.jsx"))});
const html14 = renderToString(React.createElement(PianoKeyboard, { startMidi: 60, whiteCount: 14 }));
const html21 = renderToString(React.createElement(PianoKeyboard, { startMidi: 60, whiteCount: 21 }));
const html52 = renderToString(React.createElement(PianoKeyboard, { startMidi: 21, whiteCount: 52 }));
process.stdout.write(JSON.stringify({ html14, html21, html52 }));
`;

  const data = JSON.parse(bundleAndRun(entry));
  const brancas = (html) => (html.match(/min-h-24/g) || []).length;

  assert.equal(brancas(data.html14), 14);
  assert.equal(brancas(data.html21), 21);
  assert.equal(brancas(data.html52), 52);

  // Com 14 brancas a partir de C4, a faixa termina em B5.
  assert.ok(data.html14.includes('aria-label="C4"'));
  assert.ok(data.html14.includes('aria-label="B5"'));
  assert.ok(!data.html14.includes('aria-label="C6"'));
});

test("SSR PartituraScreen: janela do teclado clampa no topo do piano (não passa de C8)", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(HIGH_PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const keyboardIndex = html.indexOf('aria-label="Teclado virtual"');
  const keyboardHtml = html.slice(keyboardIndex);

  // SSR não mede largura: o padrão é 14 brancas. A peça é aguda (B7), então
  // o início é clampado para a faixa ainda caber até C8 (D6..C8).
  assert.ok(keyboardHtml.includes('aria-label="D6"'), "primeira branca D6");
  assert.ok(keyboardHtml.includes('aria-label="C8"'), "última branca C8");
  assert.ok(!keyboardHtml.includes('aria-label="C4"'), "não começa mais em C4");
});

test("SSR PartituraScreen: janela inicial contém as notas da peça (14 brancas)", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PIECE_PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const brancas = brancasDoTeclado(html);

  // A peça (C4..F4) cabe nas 14 brancas, com margem abaixo: C3..B4.
  assert.equal(brancas[0], "C3", `primeira branca com margem: ${brancas.join(" ")}`);
  assert.equal(brancas[brancas.length - 1], "B4", `última branca: ${brancas.join(" ")}`);

  // As alturas tocadas — inclusive o primeiro checkpoint (C4) — têm tecla.
  for (const nota of ["C4", "E4", "F4"]) {
    assert.ok(brancas.includes(nota), `${nota} visível: ${brancas.join(" ")}`);
  }
});

test("SSR PartituraScreen: peça mais larga que a janela começa na nota mais grave", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(WIDE_PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const brancas = brancasDoTeclado(html);

  // C4..C6 não cabe em 14 brancas: sem margem, a janela começa em C4.
  assert.equal(brancas[0], "C4", `começa na nota mais grave: ${brancas.join(" ")}`);
  assert.ok(brancas.includes("C4"), `C4 visível: ${brancas.join(" ")}`);
});

test("SSR PartituraScreen: controles em linhas estáveis (slot de pausa e status com altura)", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PartituraScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PartituraScreen.jsx"))});
const { normalizePattern } = require(${JSON.stringify(join(ROOT, "src/lib/pattern.js"))});

const pattern = normalizePattern(${JSON.stringify(PATTERN)});
const html = renderToString(React.createElement(PartituraScreen, {
  pattern,
  onBack: () => {},
  onFinish: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);
  const tagFor = (marker) => {
    const i = html.indexOf(marker);
    assert.ok(i >= 0, `presente: ${marker}`);
    return html.slice(html.lastIndexOf("<", i), html.indexOf(">", i));
  };

  // Duas linhas de controle com papéis estáveis.
  assert.ok(html.includes('data-row="modo"'), "linha de modo/mãos/loop");
  assert.ok(html.includes('data-row="transporte"'), "linha de transporte");

  // O slot de pausa existe mesmo parado: Pausar/Continuar não deslocam nada.
  const slotTag = tagFor('data-slot="pausa"');
  assert.ok(/\bw-32\b/.test(slotTag), `slot com largura fixa: ${slotTag}`);

  // Status em linha própria, com altura reservada. O marcador é próprio do
  // módulo MIDI: o ScoreView também usa role="status" para o loading.
  const statusTag = tagFor('data-status="modulo-midi"');
  assert.ok(/\bmin-h-5\b/.test(statusTag), `status com altura reservada: ${statusTag}`);

  // Rótulos dinâmicos com largura fixa.
  const transporteTag = tagFor('data-acao="transporte"');
  assert.ok(/\bw-32\b/.test(transporteTag), `Começar/Parar com largura fixa: ${transporteTag}`);

  const midiTag = tagFor('data-acao="midi"');
  assert.ok(/\bw-64\b/.test(midiTag), `Conectar/Desconectar com largura fixa: ${midiTag}`);
  // Em 320 px o conteúdo do Card tem ~248 px: o botão não pode estourar o
  // padding (w-64 continua, mas encolhe até a largura disponível).
  assert.ok(/\bmax-w-full\b/.test(midiTag), `Conectar/Desconectar limitado à largura: ${midiTag}`);
});
