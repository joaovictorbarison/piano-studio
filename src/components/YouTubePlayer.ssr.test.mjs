/**
 * Teste de fumaça (SSR) do player do YouTube.
 *
 * Trava o contrato do player com links curtos: um `youtu.be` precisa virar
 * embed com `rel=0` e manter o iframe em tela cheia.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("o player renderiza embed de uma URL curta do YouTube", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { YouTubePlayer } = require(${JSON.stringify(join(ROOT, "src/components/YouTubePlayer.jsx"))});

const html = renderToString(React.createElement(YouTubePlayer, {
  url: "https://youtu.be/dQw4w9WgXcQ",
}));

process.stdout.write(html);
`;

  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-youtube-player-"));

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

    assert.match(html, /youtube\.com\/embed\/dQw4w9WgXcQ\?rel=0/);
    assert.match(html, /allowfullscreen/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
