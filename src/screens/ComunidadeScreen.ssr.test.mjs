/**
 * Teste de fumaça (SSR) da Comunidade.
 *
 * Trava o contrato mínimo da tela: ela precisa explicar que o feed é fechado
 * ao professor vinculado e expor o painel de notificações e o botão de voltar.
 * Sem esse aviso, um aluno poderia acreditar que o post é público.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("a Comunidade mostra o aviso de feed fechado e o painel de notificações", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { ComunidadeScreen } = require(${JSON.stringify(join(ROOT, "src/screens/ComunidadeScreen.jsx"))});

const html = renderToString(React.createElement(ComunidadeScreen, {
  cloud: { type: "aluno", status: "conectado", email: "a@teste.com" },
  onBack: () => {},
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-comunidade-"));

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

    assert.match(html, /Feed/);
    assert.match(html, /Comunidade fechada/);
    assert.match(html, /Notificações/);
    assert.match(html, /Carregando/);
    assert.match(html, /Voltar/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
