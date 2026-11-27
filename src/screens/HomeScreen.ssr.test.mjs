/**
 * Teste de fumaça (SSR) do card da Escola no “Hoje” (T9).
 *
 * Trava o contrato do card: “Minha turma · <nome>”, contadores exatos
 * sem separador `<!-- -->`, a última publicação com rótulo, o botão
 * irmão “Ver na Comunidade” FORA do `<button>` do card, nenhum dia da
 * semana dentro do card (o dia da semana fica no PageHeader) e a versão
 * discreta “Escola disponível na nuvem” quando `resumoEscola` ausente.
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
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-home-"));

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

/**
 * Renderiza `HomeScreen` em SSR com o estado mínimo e devolve o HTML.
 * `resumoEscola === undefined` simula offline / sem nuvem / falha.
 */
function renderHome(resumoEscola, cloudConectado = false) {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { HomeScreen } = require(${JSON.stringify(join(ROOT, "src/screens/HomeScreen.jsx"))});

const html = renderToString(React.createElement(HomeScreen, {
  state: { settings: { userName: "João" }, routines: [], sessions: [], quiz: {} },
  onStartRoutine: () => {},
  onNavigate: () => {},
  onOpenSession: () => {},
  onOpenQuiz: () => {},
  resumoEscola: ${JSON.stringify(resumoEscola)},
  cloudConectado: ${JSON.stringify(cloudConectado)},
}));

process.stdout.write(html);
`;

  return bundleAndRun(entry);
}

test("com resumoEscola o card da Escola mostra turma, novidades, publicação e pendências", { timeout: 60000 }, () => {
  const html = renderHome({
    tituloTurma: "Turma 7A",
    novidades: 3,
    entregasPendentes: 1,
    ultimaPublicacao: { titulo: "Escala maior – parte 2" },
  });

  // Textos exatos (F2): um único nó de texto, sem `<!-- -->` no meio.
  assert.match(html, /Minha turma · Turma 7A/);
  assert.match(html, /3 novidades/);
  assert.match(html, /1 entrega pendente/);
  assert.match(html, /Escala maior – parte 2/);

  // O card inteiro é um <button> e o texto do card está dentro dele.
  const cardStart = html.indexOf("Minha turma");
  assert.ok(cardStart !== -1, "o card da turma deve aparecer no HTML");
  const openTagStart = html.lastIndexOf("<button", cardStart);
  assert.ok(openTagStart !== -1, "o card deve ser um <button>");
  const openTagEnd = html.indexOf(">", openTagStart);
  assert.ok(openTagEnd < cardStart, "a tag de abertura do botão vem antes do texto");
  assert.ok(
    !html.slice(openTagEnd + 1, cardStart).includes("</button>"),
    "o texto do card deve estar dentro de um <button> aberto",
  );

  // F4: “Ver na Comunidade” é IRMÃO — aparece depois do </button> do card.
  const cardClose = html.indexOf("</button>", cardStart);
  assert.ok(cardClose !== -1, "o <button> do card deve fechar");
  const afterCard = html.slice(cardClose + "</button>".length);
  assert.match(afterCard, /Ver na Comunidade/);

  // F1: nenhum dia da semana DENTRO do card (de “Minha turma” até “pendente”).
  const pendenteEnd = html.indexOf("pendente", cardStart) + "pendente".length;
  const cardSlice = html.slice(cardStart, pendenteEnd);
  assert.doesNotMatch(
    cardSlice,
    /segunda|terça|quarta|quinta|sexta|sábado|domingo/i,
  );

  // F3: com resumo presente, a contagem zero é real e aparece.
  const zeroHtml = renderHome({
    tituloTurma: "Minha escola",
    novidades: 0,
    entregasPendentes: 0,
    ultimaPublicacao: null,
  });
  assert.match(zeroHtml, /Minha turma · Minha escola/);
  assert.match(zeroHtml, /0 novidades/);
  assert.match(zeroHtml, /0 entregas pendentes/);
  assert.doesNotMatch(zeroHtml, /Ver na Comunidade/);
});

test("sem resumoEscola o card mostra Escola disponível na nuvem, sem turma nem novidades", { timeout: 60000 }, () => {
  const html = renderHome(undefined);

  assert.match(html, /Escola disponível na nuvem/);
  assert.doesNotMatch(html, /Minha turma/);
  assert.doesNotMatch(html, /novidades/);
  assert.doesNotMatch(html, /entregas pendentes/);
  assert.doesNotMatch(html, /Ver na Comunidade/);
});

test("sem nuvem, o Hoje oferece atalho para recuperar dados e escola", { timeout: 60000 }, () => {
  const html = renderHome(undefined, false);

  assert.match(html, /Recupere seus dados e sua escola na nuvem/);
  assert.match(html, /Entrar na nuvem/);
});

test("com nuvem conectada, o atalho de nuvem desaparece", { timeout: 60000 }, () => {
  const html = renderHome(undefined, true);

  assert.doesNotMatch(html, /Recupere seus dados e sua escola na nuvem/);
  assert.doesNotMatch(html, /Entrar na nuvem/);
});
