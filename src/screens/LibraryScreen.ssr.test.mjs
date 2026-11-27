/**
 * Teste de fumaça (SSR) da Biblioteca.
 *
 * As seis áreas já estão implementadas: nenhuma deve exibir selo de fase nem
 * o card antigo que prometia teoria e aulas para depois.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

function renderLibrary() {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { LibraryScreen } = require(${JSON.stringify(join(ROOT, "src/screens/LibraryScreen.jsx"))});

const html = renderToString(React.createElement(LibraryScreen, {
  onNavigate: () => {},
  onAddMidiPiece: async () => ({ ok: true }),
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-biblioteca-"));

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

test("a Biblioteca mostra as cinco áreas sem aulas, marcadores de fase nem card de roadmap", { timeout: 60000 }, () => {
  const html = renderLibrary();

  for (const titulo of [
    "Catálogo de peças",
    "Exercícios",
    "Backing tracks",
    "Teoria",
    "Abrir MIDI",
  ]) {
    assert.match(html, new RegExp(titulo));
  }
  assert.doesNotMatch(html, /Fase [0-9]/);
  assert.doesNotMatch(html, /Cada área entra em uma fase/);
  assert.doesNotMatch(html, /chega com o ciclo das quintas/);
  assert.doesNotMatch(html, /Aulas/);
  assert.doesNotMatch(html, /teoria e aulas/);
});
