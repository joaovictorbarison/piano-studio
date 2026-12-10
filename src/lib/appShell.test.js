import test from "node:test";
import assert from "node:assert/strict";

import { mainClassName } from "./appShell.js";

test("mainClassName: módulo MIDI (partitura) remove o teto de largura com max-w-none", () => {
  const classes = mainClassName("partitura").split(/\s+/);

  assert.ok(classes.includes("max-w-none"));
  assert.ok(!classes.includes("max-w-5xl"));
});

test("mainClassName: módulo MIDI mantém mx-auto w-full", () => {
  const classes = mainClassName("partitura").split(/\s+/);

  assert.ok(classes.includes("mx-auto"));
  assert.ok(classes.includes("w-full"));
});

test("mainClassName: resto do app mantém max-w-5xl", () => {
  for (const screen of ["hoje", "biblioteca", "sessao", "levada", "grade", "config"]) {
    const classes = mainClassName(screen).split(/\s+/);

    assert.ok(classes.includes("max-w-5xl"), `screen=${screen}`);
    assert.ok(!classes.includes("max-w-none"), `screen=${screen}`);
    assert.ok(classes.includes("mx-auto"), `screen=${screen}`);
    assert.ok(classes.includes("w-full"), `screen=${screen}`);
  }
});

test("mainClassName: só max-w-none ou max-w-5xl, nunca os dois", () => {
  for (const screen of ["partitura", "hoje", "partitura-extra", "", null, undefined]) {
    const classes = mainClassName(screen).split(/\s+/);
    const temNone = classes.includes("max-w-none");
    const tem5xl = classes.includes("max-w-5xl");

    assert.notEqual(temNone, tem5xl, `screen=${screen}`);
  }
});
