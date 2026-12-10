/**
 * Teste de fumaça (SSR) da tela da peça.
 *
 * Peças do catálogo que têm uma partitura erudita embutida devem mostrar o
 * botão "Ver partitura tocável" e a linha de crédito da fonte. Peças sem
 * partitura embutida não mostram nenhum dos dois.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

function renderPiece(overrides = {}) {
  const piece = {
    id: "p1",
    catalogId: "traumerei",
    title: "Träumerei",
    key: "Fá maior",
    bpm: 66,
    source: "public-domain",
    stage: "praticando",
    notes: "",
    attachments: [],
    ...overrides,
  };

  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PieceDetailScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PieceDetailScreen.jsx"))});

const html = renderToString(React.createElement(PieceDetailScreen, {
  piece: ${JSON.stringify(piece)},
  sessions: [],
  requestConfirm: () => {},
  onBack: () => {},
  onUpdate: () => {},
  onDelete: () => {},
  onOpenPattern: () => {},
  onOpenPatternDraft: () => {},
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-peca-"));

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

test("peça erudita mostra botão Tocar e crédito da fonte", { timeout: 60000 }, () => {
  const html = renderPiece({ catalogId: "traumerei" });
  assert.match(html, /Tocar/);
  assert.match(html, /Partitura:/);
  assert.match(html, /Domínio público/);
});

test("peça com partitura embutida recém-adicionada mostra o botão e o crédito", { timeout: 60000 }, () => {
  const html = renderPiece({ catalogId: "minueto-em-sol" });
  assert.match(html, /Tocar/);
  assert.match(html, /Partitura:/);
});

test("peça sem partitura embutida não mostra o botão nem o crédito", { timeout: 60000 }, () => {
  const html = renderPiece({ catalogId: "yesterday" });
  assert.doesNotMatch(html, /Tocar/);
  assert.doesNotMatch(html, /Partitura:/);
});

test("Tocar esta partitura (MIDI) não recebe o evento de clique como anexo", () => {
  // `onClick={handlePlayMidi}` passava o MouseEvent como `attachment`, e a
  // leitura falhava com "arquivo não encontrado". Sem DOM no projeto, a
  // trava é no nível da fonte — o handler é chamado sem argumento.
  const src = readFileSync(new URL("./PieceDetailScreen.jsx", import.meta.url), "utf8");
  assert.match(src, /onClick=\{\(\) => handlePlayMidi\(\)\}/);
  assert.doesNotMatch(src, /onClick=\{handlePlayMidi\}/);
});
