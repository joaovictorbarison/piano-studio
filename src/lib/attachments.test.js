import test from "node:test";
import assert from "node:assert/strict";

import {
  ATTACHMENT_MAX_BYTES,
  clearAttachments,
  detectarTipoMaterial,
  isAttachmentStorageAvailable,
  isReadableAttachment,
  validateAttachmentFile,
} from "./attachments.js";

test("validateAttachmentFile aceita .mid / .midi além de PDF e imagem", () => {
  assert.deepEqual(
    validateAttachmentFile({
      name: "melodia.mid",
      type: "audio/midi",
      size: 10 * 1024,
    }),
    { ok: true },
  );
  assert.deepEqual(
    validateAttachmentFile({
      name: "melodia.mid",
      type: "audio/x-midi",
      size: 10 * 1024,
    }),
    { ok: true },
  );
  assert.deepEqual(
    validateAttachmentFile({
      name: "melodia.midi",
      type: "application/octet-stream",
      size: 10 * 1024,
    }),
    { ok: true },
  );
  // PDF/imagem continuam aceitos (mensagem de erro fala de MIDI).
  assert.match(
    validateAttachmentFile({ type: "text/plain", size: 10 }).error,
    /MIDI/,
  );
});

test("validateAttachmentFile aceita PDF e imagem dentro do limite", () => {
  assert.deepEqual(
    validateAttachmentFile({
      name: "partitura.pdf",
      type: "application/pdf",
      size: 2 * 1024 * 1024,
    }),
    { ok: true },
  );
  assert.deepEqual(
    validateAttachmentFile({
      name: "foto.png",
      type: "image/png",
      size: 500 * 1024,
    }),
    { ok: true },
  );
});

test("validateAttachmentFile recusa tipo errado, vazio e grande demais", () => {
  assert.equal(
    validateAttachmentFile({ type: "text/plain", size: 10 }).ok,
    false,
  );
  assert.equal(
    validateAttachmentFile({ type: "application/pdf", size: 0 }).ok,
    false,
  );
  assert.equal(
    validateAttachmentFile({
      type: "application/pdf",
      size: ATTACHMENT_MAX_BYTES + 1,
    }).ok,
    false,
  );
  assert.equal(validateAttachmentFile(null).ok, false);
});

test("validateAttachmentFile explica o motivo em português", () => {
  assert.match(
    validateAttachmentFile({ type: "text/plain", size: 10 }).error,
    /PDF ou uma imagem/,
  );
  assert.match(
    validateAttachmentFile({ type: "application/pdf", size: 0 }).error,
    /vazio/,
  );
  assert.match(
    validateAttachmentFile({
      type: "application/pdf",
      size: ATTACHMENT_MAX_BYTES + 1,
    }).error,
    /10 MB/,
  );
});

test("isAttachmentStorageAvailable devolve false no Node", () => {
  assert.equal(isAttachmentStorageAvailable(), false);
});

test("clearAttachments avisa que não há armazenamento no Node", async () => {
  assert.deepEqual(await clearAttachments(), { ok: false });
});

test("detectarTipoMaterial identifica material por tipo (pdf, imagem ou outro)", () => {
  // PDF: por MIME ou por extensão.
  assert.equal(detectarTipoMaterial({ type: "application/pdf" }), "pdf");
  assert.equal(detectarTipoMaterial({ type: "application/pdf", name: "partitura.pdf" }), "pdf");
  assert.equal(detectarTipoMaterial({ name: "partitura.pdf" }), "pdf");

  // Imagem: por MIME ou por extensão.
  assert.equal(detectarTipoMaterial({ type: "image/jpeg" }), "image");
  assert.equal(detectarTipoMaterial({ name: "foto.jpg" }), "image");

  // Outro: MIME não reconhecido.
  assert.equal(detectarTipoMaterial({ type: "text/plain" }), "outro");
});

test("detectarTipoMaterial devolve 'outro' para entrada nula", () => {
  assert.equal(detectarTipoMaterial(null), "outro");
  assert.equal(detectarTipoMaterial(undefined), "outro");
});

test("detectarTipoMaterial usa blob.type quando type não vem preenchido", () => {
  assert.equal(detectarTipoMaterial({ blob: { type: "application/pdf" } }), "pdf");
  assert.equal(detectarTipoMaterial({ blob: { type: "image/jpeg" } }), "image");
  assert.equal(detectarTipoMaterial({ blob: { type: "text/plain" } }), "outro");
});

test("detectarTipoMaterial normaliza nome e extensão para minúsculas", () => {
  assert.equal(detectarTipoMaterial({ name: "PARTITURA.PDF" }), "pdf");
  assert.equal(detectarTipoMaterial({ name: "Foto.PNG" }), "image");
  assert.equal(detectarTipoMaterial({ type: "IMAGE/JPEG" }), "image");
});

test("isReadableAttachment aceita PDF/imagem por extensão quando MIME não vem preenchido", () => {
  assert.equal(isReadableAttachment({ name: "partitura.pdf", type: "application/octet-stream" }), true);
  assert.equal(isReadableAttachment({ name: "foto.jpg" }), true);
  assert.equal(isReadableAttachment({ name: "PARTITURA.PDF" }), true);
  assert.equal(isReadableAttachment({ name: "quadro.JpG" }), true);
  assert.equal(isReadableAttachment({ name: "audio.mid", type: "audio/midi" }), false);
  assert.equal(isReadableAttachment(null), false);
});

test("validateAttachmentFile aceita PDF/imagem por extensão quando MIME não vem preenchido", () => {
  assert.deepEqual(
    validateAttachmentFile({ name: "partitura.pdf", type: "application/octet-stream", size: 1024 }),
    { ok: true },
  );
  assert.deepEqual(
    validateAttachmentFile({ name: "foto.png", type: "", size: 1024 }),
    { ok: true },
  );
});
