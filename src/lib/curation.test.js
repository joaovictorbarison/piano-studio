import test from "node:test";
import assert from "node:assert/strict";

import {
  CURATION_CACHE_KEY,
  cacheForStudent,
  clearCurationCache,
  curationForPiece,
  curationIsEmpty,
  loadCurationFile,
  normalizeCurationRow,
  orderVideosWithMain,
  readCurationCache,
  videoFromUrl,
  writeCurationCache,
} from "./curation.js";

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

function memoria() {
  const dados = new Map();
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  };
}

test("videoFromUrl aceita YouTube e devolve formato do catálogo", () => {
  const result = videoFromUrl("https://youtu.be/abc12345678", { title: "Aula", credit: "Canal" });
  assert.equal(result.ok, true);
  assert.equal(result.video.url, "https://www.youtube.com/watch?v=abc12345678");
  assert.equal(result.video.source, "YouTube");
  assert.equal(result.video.title, "Aula");
});

test("videoFromUrl recusa Instagram, link inválido e título vazio", () => {
  assert.equal(videoFromUrl("https://www.instagram.com/reel/abc12345678/", { title: "X" }).ok, false);
  assert.equal(videoFromUrl("nada", { title: "X" }).ok, false);
  assert.equal(videoFromUrl("https://youtu.be/abc12345678", { title: "  " }).ok, false);
});

test("orderVideosWithMain põe o principal em primeiro sem mutar a lista", () => {
  const videos = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const ordered = orderVideosWithMain(videos, "c");
  assert.deepEqual(ordered.map((v) => v.id), ["c", "a", "b"]);
  assert.deepEqual(videos.map((v) => v.id), ["a", "b", "c"]);
  assert.deepEqual(orderVideosWithMain(videos, "nao-existe").map((v) => v.id), ["a", "b", "c"]);
});

test("cache de curadoria faz round-trip e ignora outro aluno", () => {
  const storage = memoria();
  const entry = { studentId: "aluno-1", professorId: "prof-1", updatedAt: "2026-11-30T10:00:00Z", byCatalogId: { x: { catalogId: "x" } } };
  assert.equal(writeCurationCache(entry, storage), true);
  assert.ok(storage.getItem(CURATION_CACHE_KEY));
  assert.deepEqual(readCurationCache(storage), entry);
  assert.deepEqual(cacheForStudent(readCurationCache(storage), "aluno-1"), entry);
  assert.equal(cacheForStudent(readCurationCache(storage), "aluno-2"), null);
});

test("cache inválido ou corrompido é descartado", () => {
  const storage = memoria();
  storage.setItem(CURATION_CACHE_KEY, "{nao-e-json");
  assert.equal(readCurationCache(storage), null);
  writeCurationCache({ studentId: "a" }, storage);
  assert.equal(readCurationCache(storage), null);
  clearCurationCache(storage);
  assert.equal(storage.getItem(CURATION_CACHE_KEY), null);
});

test("loadCurationFile recusa anexo sem caminho antes de tocar na rede", async () => {
  const result = await loadCurationFile({ id: "att_1", name: "x.pdf" });
  assert.equal(result.ok, false);
  assert.match(result.error, /partitura/i);
});
