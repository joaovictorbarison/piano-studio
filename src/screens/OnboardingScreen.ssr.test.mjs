/**
 * Teste de fumaça (SSR) das duas trilhas do onboarding.
 *
 * Trava os rótulos que o João escolheu e a presença do formulário de nuvem
 * sem depender de clique: `modoInicial` renderiza cada etapa diretamente.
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
  const dir = mkdtempSync(join(ROOT, ".superpowers", "sdd-onboarding-"));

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

function renderOnboarding(
  modoInicial,
  cloud = { status: "sem_conta", busy: false, error: "" },
) {
  const entry = `
const React = require("react");
const { renderToString } = require("react-dom/server");
const { OnboardingScreen } = require(${JSON.stringify(join(ROOT, "src/screens/OnboardingScreen.jsx"))});

const html = renderToString(React.createElement(OnboardingScreen, {
  initialName: "João",
  modoInicial: ${JSON.stringify(modoInicial)},
  cloud: ${JSON.stringify(cloud)},
  onStart: () => {},
  onNuvemEntrar: async () => ({ ok: false }),
  onNuvemCriarConta: async () => ({ ok: false }),
  onLimparErroNuvem: () => {},
}));

process.stdout.write(html);
`;

  return bundleAndRun(entry);
}

test("trilha local mostra nome e Continuar sem nuvem, sem formulário de nuvem", { timeout: 60000 }, () => {
  const html = renderOnboarding("local");

  assert.match(html, /Como você quer ser chamado\?/);
  assert.match(html, /Continuar sem nuvem/);
  assert.match(html, /Entrar na nuvem/);
  assert.doesNotMatch(html, /E-mail para a nuvem/);
  assert.doesNotMatch(html, /Pular por agora/);
});

test("trilha de nuvem mostra e-mail, senha, tipo, Entrar, Criar conta e Voltar", { timeout: 60000 }, () => {
  const html = renderOnboarding("nuvem");

  assert.match(html, /E-mail para a nuvem/);
  assert.match(html, /Senha/);
  assert.match(html, /Aluno/);
  assert.match(html, /Professor/);
  assert.match(html, />Entrar</);
  assert.match(html, /Criar conta/);
  assert.match(html, /Voltar/);
  assert.doesNotMatch(html, /Continuar sem nuvem/);
});

test("erro da nuvem aparece no onboarding", { timeout: 60000 }, () => {
  const html = renderOnboarding("nuvem", {
    status: "sem_conta",
    busy: false,
    error: "Senha inválida.",
  });

  assert.match(html, /Senha inválida\./);
  assert.match(html, /role="alert"/);
});
