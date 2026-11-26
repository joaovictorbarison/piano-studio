/**
 * Teste de fumaça (SSR) de Configurações.
 *
 * O plano F7C pede a exclusão da conta também em Configurações — não basta
 * esconder a ação dentro de Privacidade. este teste trava a presença do botão
 * quando há uma conta conectada.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("Configurações oferece apagar a conta quando conectado na nuvem", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { SettingsScreen } = require(${JSON.stringify(join(ROOT, "src/screens/SettingsScreen.jsx"))});

const html = renderToString(React.createElement(SettingsScreen, {
  settings: { userName: "Ana" },
  cloud: { status: "conectado", email: "ana@teste.com", type: "aluno", busy: false, error: "" },
  onSaveName: () => {},
  onResetData: () => {},
  onNavigate: () => {},
  onExportBackup: () => {},
  onImportBackup: () => {},
  onApagarConta: async () => ({ ok: true }),
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-settings-"));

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

    assert.match(html, /Apagar minha conta/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
