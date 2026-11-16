/**
 * Teste de fumaça (SSR) do detalhe da rotina.
 *
 * O critério de aceite do piloto é "abrindo a rotina, a partitura do
 * exercício aparece inline". Este teste trava isso sem depender de
 * testing-library: monta a tela com o servidor de React e confere as
 * duas coisas que o aluno precisa ver — o botão "Ouvir exemplo" e a
 * partitura com rolagem horizontal (papel mais largo que o telefone).
 *
 * Se o `patternId` de um exercício/levada sumir numa refatoração, este
 * teste falha — sem ele a regressão só apareceria na revisão do dono.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("o detalhe da rotina renderiza a partitura inline do piloto", { timeout: 60000 }, () => {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { RoutineDetailScreen } = require(${JSON.stringify(join(ROOT, "src/screens/RoutineDetailScreen.jsx"))});

const routine = {
  id: "r1",
  title: "Piloto",
  description: "",
  createdAt: "2026-11-16T00:00:00.000Z",
  items: [
    { id: "i1", name: "Arpejo de tríade", minutes: 6, exerciseId: "tec-arpejo", category: "tecnica" },
    { id: "i2", name: "Levada bossa 1", minutes: 5, levadaId: "levada-05", category: "tecnica" },
    { id: "i3", name: "Item livre, sem padrão", minutes: 5 },
  ],
};

const html = renderToString(React.createElement(RoutineDetailScreen, {
  routine,
  pieces: [],
  onOpenPiece: () => {},
  onStart: () => {},
  onEdit: () => {},
  onDuplicate: () => {},
  onToggleArchive: () => {},
  onBack: () => {},
}));

process.stdout.write(html);
`;

  // Escreve o entry dentro do repo (git-ignored) para o esbuild resolver node_modules/.
  mkdirSync(join(ROOT, ".superpowers"), { recursive: true });
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-ssr-"));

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

    // O botão "Ouvir exemplo" existe nos itens com partitura.
    assert.match(html, /Ouvir exemplo/);
    // A partitura inline permite rolagem horizontal (papel mais largo que a tela).
    assert.match(html, /overflow-x-auto/);
    // O item livre (sem patternId) não ganha partitura nem placeholder.
    assert.match(html, /Item livre, sem padrão/);
    assert.equal((html.match(/Ouvir exemplo/g) || []).length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
