import test from "node:test";
import assert from "node:assert/strict";

import {
  ATTACHMENT_MAX_BYTES,
  clearAttachments,
  isAttachmentStorageAvailable,
  validateAttachmentFile,
} from "./attachments.js";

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
