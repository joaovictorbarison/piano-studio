/**
 * Teste de fumaça (SSR) da tela Escola.
 *
 * Trava o contrato mínimo do hub: nome da turma (ou o fallback "Minha
 * escola"), os quatro atalhos escolares, o contador de não lidas da
 * Comunidade no mesmo formato do antigo "Mais" e o card de nuvem quando
 * não há sessão.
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
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-escola-"));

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

test("a tela Escola mostra a turma, os atalhos e as notificações da Comunidade", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { EscolaScreen } = require(${JSON.stringify(join(ROOT, "src/screens/EscolaScreen.jsx"))});

const html = renderToString(React.createElement(EscolaScreen, {
  onNavigate: () => {},
  notificationCount: 2,
  turmaNome: "Turma 7A",
  conectado: true,
  tipo: "professor",
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.match(html, /Escola/);
  assert.match(html, /Turma 7A/);
  assert.match(html, /Aulas/);
  assert.match(html, /Comunidade/);
  assert.match(html, /Professor/);
  assert.match(html, /Chat/);
  assert.doesNotMatch(html, /Entrar em turma/);
  assert.match(html, /aria-label="Comunidade, 2 notificações não lidas"/);
});

test("sem nuvem a tela Escola cai para Minha escola e aponta para Configurações", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { EscolaScreen } = require(${JSON.stringify(join(ROOT, "src/screens/EscolaScreen.jsx"))});

const html = renderToString(React.createElement(EscolaScreen, {
  onNavigate: () => {},
  notificationCount: 0,
  turmaNome: null,
  conectado: false,
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.match(html, /Minha escola/);
  assert.match(html, /Configurações/);
});
