import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { GROOVES, GROOVE_IDS, getGroove } from "./grooveCatalog.js";
import { DRUM_SAMPLE_MANIFEST, pickSample } from "../lib/drumKit.js";
import { applySwing, getGrooveEventsForBeat } from "../lib/groove.js";

test("catálogo tem dez grooves 4/4 com BPM e padrão válidos", () => {
  assert.equal(GROOVES.length, 10);
  assert.deepEqual(GROOVE_IDS, [
    "jazz-swing",
    "blues-shuffle",
    "bossa-nova",
    "rock-backbeat",
    "pop-backbeat",
    "pop-ballad",
    "samba-rock",
    "marcha-popular",
    "funk-backbeat",
    "reggae-one-drop",
  ]);

  for (const groove of GROOVES) {
    assert.equal(groove.timeSignature, "4/4");
    assert.ok(groove.bpm.min >= 40 && groove.bpm.max <= 220);
    assert.ok(groove.bpm.default >= groove.bpm.min);
    assert.ok(groove.bpm.default <= groove.bpm.max);
    assert.ok(groove.pattern.length > 0);
    assert.equal(getGroove(groove.id)?.id, groove.id);
  }
});

test("samba-rock acrescenta samba-rock em 4/4 com kit stick", () => {
  const groove = getGroove("samba-rock");
  assert.ok(groove);
  assert.equal(groove.name, "Samba-rock");
  assert.equal(groove.kit, "stick");
  assert.deepEqual(groove.bpm, { min: 80, default: 100, max: 150 });
  assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === 2.5));
  assert.ok(groove.pattern.some((e) => e.inst === "snare" && e.at === 1));
  assert.ok(groove.pattern.some((e) => e.inst === "hatClosed" && e.at === 7.5));
});

test("marcha-popular acrescenta marcha em 4/4", () => {
  const groove = getGroove("marcha-popular");
  assert.ok(groove);
  assert.equal(groove.name, "Marcha");
  assert.deepEqual(groove.bpm, { min: 80, default: 110, max: 160 });
  assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === 0));
  assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === 4));
  assert.ok(groove.pattern.some((e) => e.inst === "snare" && e.at === 3));
  assert.ok(groove.pattern.some((e) => e.inst === "crash" && e.every === 8));
});

test("funk-backbeat acrescenta funk sincopado em 4/4", () => {
  const groove = getGroove("funk-backbeat");
  assert.ok(groove);
  assert.equal(groove.name, "Funk");
  assert.deepEqual(groove.bpm, { min: 80, default: 100, max: 130 });
  for (const at of [0, 0.5, 2.5, 4, 4.5, 6.5]) {
    assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === at));
  }
  assert.ok(groove.pattern.some((e) => e.inst === "snare" && e.at === 5));
});

test("reggae-one-drop acrescenta one-drop em 4/4", () => {
  const groove = getGroove("reggae-one-drop");
  assert.ok(groove);
  assert.equal(groove.name, "Reggae one-drop");
  assert.deepEqual(groove.bpm, { min: 60, default: 80, max: 110 });
  assert.deepEqual(
    groove.pattern.filter((e) => e.inst === "kick").map((e) => e.at),
    [2, 6],
  );
  assert.deepEqual(
    groove.pattern.filter((e) => e.inst === "snare").map((e) => e.at),
    [2, 6],
  );
});

test("grooves novos são retos, 4/4, e usam instrumentos reais do kit", () => {
  const novos = ["samba-rock", "marcha-popular", "funk-backbeat", "reggae-one-drop"];
  for (const id of novos) {
    const groove = getGroove(id);
    assert.ok(groove, id);
    const permitidos = [
      ...Object.keys(DRUM_SAMPLE_MANIFEST[groove.kit] ?? {}),
      ...Object.keys(DRUM_SAMPLE_MANIFEST.shared),
    ];
    assert.equal(groove.swing, 0.5);
    assert.equal(applySwing(0.5, groove.swing), 0.5);
    assert.equal(groove.timeSignature, "4/4");
    assert.equal(groove.bars, 2);
    assert.ok(groove.bpm.min >= 40 && groove.bpm.max <= 220);
    assert.ok(groove.bpm.default >= groove.bpm.min);
    assert.ok(groove.bpm.default <= groove.bpm.max);
    for (const e of groove.pattern) {
      assert.ok(permitidos.includes(e.inst), `${id}: ${e.inst}`);
      assert.ok(Number.isFinite(e.at) && e.at >= 0 && e.at < 8, `${id} at=${e.at}`);
      assert.ok(Number.isFinite(e.vel) && e.vel > 0 && e.vel <= 1, `${id} vel=${e.vel}`);
      const file = pickSample({
        kit: groove.kit,
        inst: e.inst,
        velocity: e.vel,
        barIndex: 0,
        eventIndex: 0,
        baseUrl: "/",
      });
      assert.match(file, /^\/audio\/drums\/.+\.wav$/, `${id}: ${e.inst}`);
    }
  }
  assert.equal(pickSample({ kit: "stick", inst: "nope", velocity: 1, baseUrl: "/" }), "");
});

test("eventos do segundo compasso caem no ciclo de 2 compassos", () => {
  for (const id of ["samba-rock", "marcha-popular", "funk-backbeat", "reggae-one-drop"]) {
    const groove = getGroove(id);
    assert.ok(groove, id);
    const hasSecondBar = groove.pattern.some((e) => e.at >= 4);
    if (hasSecondBar) assert.ok(groove.pattern.some((e) => e.at < 4));
  }

  const reggae = getGroove("reggae-one-drop");
  assert.ok(reggae);
  assert.ok(reggae.pattern.some((e) => e.inst === "kick" && e.at === 2));
  assert.ok(reggae.pattern.some((e) => e.inst === "kick" && e.at === 6));
});

test("contratempo at=7.5 toca no segundo compasso; at=8 não entra no padrão", () => {
  const samba = getGroove("samba-rock");
  assert.ok(samba);
  assert.ok(samba.pattern.some((e) => e.at === 7.5));
  assert.ok(!samba.pattern.some((e) => e.at === 8));

  const events = getGrooveEventsForBeat("samba-rock", 1, 3);
  assert.ok(
    events.some((e) => e.inst === "hatClosed" && e.offsetBeats === 0.5),
  );
});

test("samples escolhidos por todo evento novo existem em public/", () => {
  const publicRoot = fileURLToPath(new URL("../../public/", import.meta.url));
  const novos = ["samba-rock", "marcha-popular", "funk-backbeat", "reggae-one-drop"];

  for (const id of novos) {
    const groove = getGroove(id);
    assert.ok(groove, id);
    for (const e of groove.pattern) {
      const file = pickSample({
        kit: groove.kit,
        inst: e.inst,
        velocity: e.vel,
        barIndex: 0,
        eventIndex: 0,
        baseUrl: "/",
      });
      const diskUrl = publicRoot + file.slice(1);
      assert.ok(existsSync(diskUrl), `${id}: ${e.inst}: ${diskUrl}`);
    }
  }
});
