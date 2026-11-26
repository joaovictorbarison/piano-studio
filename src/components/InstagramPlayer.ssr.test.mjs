/**
 * Teste de fumaça (SSR) do player do Instagram.
 *
 * Trava o estado inicial do componente: antes da resposta do oEmbed ele só
 * pode anunciar o carregamento — nenhum HTML do Instagram (e nenhum script)
 * é injetado no servidor.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("o player começa carregando, anuncia o estado e não injeta script", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { InstagramPlayer } = require(${JSON.stringify(join(ROOT, "src/components/InstagramPlayer.jsx"))});

const html = renderToString(React.createElement(InstagramPlayer, {
  url: "https://www.instagram.com/reel/ABC123def45/",
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-instagram-player-"));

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

    assert.match(html, /Carregando vídeo do Instagram/);
    assert.match(html, /aria-live/);
    assert.doesNotMatch(html, /<script/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
