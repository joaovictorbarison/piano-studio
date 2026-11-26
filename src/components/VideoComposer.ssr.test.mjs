/**
 * Teste de fumaça (SSR) do composer de vídeo.
 *
 * Trava o contrato do campo de link isolado da tela: ele precisa explicar
 * onde colar o vídeo e mostrar o erro de validação mesmo antes de o efeito
 * da Comunidade resolver o professor.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("o composer mostra o campo de link e o erro de validação", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { VideoComposer } = require(${JSON.stringify(join(ROOT, "src/components/VideoComposer.jsx"))});

const html = renderToString(React.createElement(VideoComposer, {
  texto: "",
  linkVideo: "",
  erroLink: "Cole um link do YouTube ou do Instagram.",
  publicando: false,
  onChangeTexto: () => {},
  onChangeLink: () => {},
  onPublicar: () => {},
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-video-composer-"));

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

    assert.match(html, /Link do vídeo \(opcional\)/);
    assert.match(html, /Cole o link do vídeo que você subiu no YouTube ou no Instagram/);
    assert.match(html, /role="alert"/);
    assert.match(html, /Cole um link do YouTube ou do Instagram\./);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
