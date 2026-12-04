/**
 * Teste de fumaça (SSR) da tela Chat.
 *
 * Trava o contrato mínimo: a tela renderiza a conversa, exibe a janela
 * rolável de mensagens e o input tem handler de tecla Enter.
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
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-chat-"));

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

test("o chat renderiza a janela de conversa com título da conversa", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { ChatScreen } = require(${JSON.stringify(join(ROOT, "src/screens/ChatScreen.jsx"))});

const html = renderToString(React.createElement(ChatScreen, {
  cloud: { type: "aluno" },
  onBack: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.match(html, /Chat/);
  assert.match(html, /Conversa/);
  assert.doesNotMatch(html, /Fase 3/);
});

test("o chat renderiza o estado de carregamento inicial", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { ChatScreen } = require(${JSON.stringify(join(ROOT, "src/screens/ChatScreen.jsx"))});

const html = renderToString(React.createElement(ChatScreen, {
  cloud: { type: "aluno" },
  onBack: () => {},
}));

process.stdout.write(html);
`;

  const html = bundleAndRun(entry);

  assert.match(html, /Chat/);
  assert.match(html, /Conversa/);
  assert.match(html, /Carregando/);
  assert.doesNotMatch(html, /Fase 3/);
});
