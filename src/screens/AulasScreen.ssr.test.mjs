/**
 * Teste de fumaça (SSR) da tela Aulas.
 *
 * Trava o contrato mínimo: a tela lista apenas materiais reais (nada de
 * "em breve" nem "Fase 3") e o estado inicial vazio diz exatamente
 * "Seu professor ainda não publicou materiais".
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
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-aulas-"));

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

test("a tela Aulas mostra materiais reais e o estado vazio de materiais", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { AulasScreen } = require(${JSON.stringify(join(ROOT, "src/screens/AulasScreen.jsx"))});

const html = renderToString(React.createElement(AulasScreen, {
  cloud: { type: "aluno" },
  onBack: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.match(html, /Aulas/);
  assert.match(html, /Seu professor ainda não publicou materiais/);
  assert.doesNotMatch(html, /em breve/i);
  assert.doesNotMatch(html, /Fase 3/);
});

test("cada material publicado mostra a data em pt-BR", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { MaterialCard } = require(${JSON.stringify(join(ROOT, "src/screens/AulasScreen.jsx"))});

if (typeof MaterialCard !== "function") {
  process.stdout.write("MATERIAL_CARD_AUSENTE");
} else {
  const html = renderToString(React.createElement(MaterialCard, {
    material: {
      id: "m1",
      title: "Aula 1",
      description: "Introdução",
      url: "https://example.com/aula-1",
      created_at: "2026-11-26T12:00:00Z",
    },
  }));
  process.stdout.write(html);
}
`;

  const html = bundleAndRun(entry);

  assert.doesNotMatch(html, /MATERIAL_CARD_AUSENTE/);
  assert.match(html, /Aula 1/);
  assert.match(html, /Introdução/);
  assert.match(html, /26 de nov\. de 2026/);
  assert.match(html, /href="https:\/\/example\.com\/aula-1"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
});

test("data inválida ou ausente no material não quebra a tela Aulas", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { MaterialCard } = require(${JSON.stringify(join(ROOT, "src/screens/AulasScreen.jsx"))});

if (typeof MaterialCard !== "function") {
  process.stdout.write("MATERIAL_CARD_AUSENTE");
} else {
  const html = renderToString(React.createElement(MaterialCard, {
    material: { id: "m2", title: "Aula 2", created_at: "data-que-nao-existe" },
  }));
  process.stdout.write(html);
}
`;

  const html = bundleAndRun(entry);

  assert.doesNotMatch(html, /MATERIAL_CARD_AUSENTE/);
  assert.match(html, /Aula 2/);
  assert.match(html, /Data não informada/);
});

test("material com storage_path mostra acoes de visualizacao (Baixar e Ver)", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { MaterialCard } = require(${JSON.stringify(join(ROOT, "src/screens/AulasScreen.jsx"))});

const html = renderToString(React.createElement(MaterialCard, {
  material: { id: "m1", title: "Aula 1", storage_path: "aluno-1/materiais/mat-1", created_at: "2026-11-26T12:00:00Z" },
}));
process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.match(html, /Aula 1/);
  assert.match(html, /Baixar arquivo/);
  assert.match(html, /Ver/);
});

test("material sem storage_path nao mostra acoes de visualizacao", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { MaterialCard } = require(${JSON.stringify(join(ROOT, "src/screens/AulasScreen.jsx"))});

const html = renderToString(React.createElement(MaterialCard, {
  material: { id: "m3", title: "Aula 3", created_at: "2026-11-26T12:00:00Z" },
}));
process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.doesNotMatch(html, /Baixar arquivo/);
  assert.doesNotMatch(html, /Ver/);
});
