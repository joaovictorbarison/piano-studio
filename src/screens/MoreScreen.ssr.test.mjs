/**
 * Teste de fumaça (SSR) da tela Mais.
 *
 * A tela ficou reduzida a ajustes: Configurações, Sobre e Privacidade.
 * As áreas que migraram para a tela da Escola (Comunidade, Professor,
 * Entrar em turma) e o player MIDI (que vive na Biblioteca) não podem
 * aparecer aqui.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("a tela Mais lista apenas ajustes e não repete áreas da Escola/Biblioteca", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { MoreScreen } = require(${JSON.stringify(join(ROOT, "src/screens/MoreScreen.jsx"))});

const html = renderToString(React.createElement(MoreScreen, {
  onNavigate: () => {},
  userName: "Ana",
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-mais-"));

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

    const html = execFileSync(process.execPath, [bundlePath], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    assert.match(html, /Configurações/);
    assert.match(html, /Sobre/);
    assert.match(html, /Privacidade/);
    assert.doesNotMatch(html, /MIDI/);
    assert.doesNotMatch(html, /Comunidade/);
    assert.doesNotMatch(html, /Professor/);
    assert.doesNotMatch(html, /Entrar em turma/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
