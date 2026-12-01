import test from "node:test";
import assert from "node:assert/strict";

import { curationForPiece, curationIsEmpty, normalizeCurationRow } from "./curation.js";

const piece = {
  id: "pec_1",
  catalogId: "ode-a-alegria",
  description: "Melodia simples em Dó maior.",
};

test("sem curadoria, devolve exatamente o catálogo", () => {
  const merged = curationForPiece(piece, null);
  assert.equal(merged.description, "Melodia simples em Dó maior.");
  assert.equal(merged.descriptionFromTeacher, false);
  assert.equal(merged.videosFromTeacher, false);
  assert.ok(merged.videos.length > 0);
  assert.deepEqual(merged.attachments, []);
});

test("texto do professor substitui e marca a origem", () => {
  const merged = curationForPiece(piece, { description: "Texto da escola.", videos: null, attachments: [] });
  assert.equal(merged.description, "Texto da escola.");
  assert.equal(merged.descriptionFromTeacher, true);
});

test("texto vazio herda o catálogo", () => {
  const merged = curationForPiece(piece, { description: "   ", videos: null, attachments: [] });
  assert.equal(merged.description, "Melodia simples em Dó maior.");
  assert.equal(merged.descriptionFromTeacher, false);
});

test("videos: null herda; videos: [] zera", () => {
  const herda = curationForPiece(piece, { description: "", videos: null, attachments: [] });
  assert.equal(herda.videosFromTeacher, false);
  assert.ok(herda.videos.length > 0);

  const zera = curationForPiece(piece, { description: "", videos: [], attachments: [] });
  assert.equal(zera.videosFromTeacher, true);
  assert.deepEqual(zera.videos, []);
});

test("peça sem catalogId ignora a curadoria", () => {
  const merged = curationForPiece(
    { id: "pec_2", catalogId: null, description: "Minha peça." },
    { description: "Do professor.", videos: [], attachments: [{ id: "a", path: "p" }] },
  );
  assert.equal(merged.description, "Minha peça.");
  assert.equal(merged.descriptionFromTeacher, false);
  assert.deepEqual(merged.videos, []);
  assert.deepEqual(merged.attachments, []);
});

test("normalizeCurationRow preserva videos nulo e descarta itens inválidos", () => {
  const row = normalizeCurationRow({
    catalog_id: "ode-a-alegria",
    description: null,
    videos: [{ id: "v1", title: "Um", url: "https://www.youtube.com/watch?v=abc12345678", credit: "Canal", source: "YouTube" }, { id: "v2" }],
    attachments: [{ id: "a1", name: "Partitura.pdf", type: "application/pdf", size: 10, path: "p/a1" }, { id: "a2" }],
    updated_at: "2026-11-30T10:00:00Z",
  });
  assert.equal(row.catalogId, "ode-a-alegria");
  assert.equal(row.description, "");
  assert.equal(row.videos.length, 1);
  assert.equal(row.attachments.length, 1);
});

test("normalizeCurationRow mantém videos null e rejeita linha sem catalog_id", () => {
  const comNull = normalizeCurationRow({ catalog_id: "x", videos: null, attachments: [] });
  assert.equal(comNull.videos, null);
  assert.equal(normalizeCurationRow({ videos: [] }), null);
});

test("curationIsEmpty distingue vazio de videos zerados", () => {
  assert.equal(curationIsEmpty({ description: " ", videos: null, attachments: [] }), true);
  assert.equal(curationIsEmpty({ description: "", videos: [], attachments: [] }), false);
  assert.equal(curationIsEmpty({ description: "", videos: null, attachments: [{ id: "a", path: "p" }] }), false);
});
