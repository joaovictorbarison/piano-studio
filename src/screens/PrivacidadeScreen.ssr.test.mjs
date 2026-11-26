/**
 * Teste de fumaça (SSR) da tela de privacidade.
 *
 * A LGPD exige que o usuário consiga entender, em linguagem simples, quais
 * dados são guardados e como pedir a exclusão. Este teste trava essas duas
 * informações como conteúdo obrigatório da tela.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("a Privacidade explica os dados da comunidade e a exclusão da conta", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { PrivacidadeScreen } = require(${JSON.stringify(join(ROOT, "src/screens/PrivacidadeScreen.jsx"))});

const html = renderToString(React.createElement(PrivacidadeScreen, {
  onNavigate: () => {},
  onExcluirConta: async () => ({ ok: false }),
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-privacidade-"));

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

    assert.match(html, /Privacidade/);
    assert.match(html, /comunidade/i);
    assert.match(html, /Supabase/i);
    assert.match(html, /Apagar minha conta/);
    assert.match(html, /guarda apenas o link/);
    assert.match(html, /YouTube ou Instagram/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
