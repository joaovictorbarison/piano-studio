import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const manifest = JSON.parse(
  readFileSync(new URL("../../public/manifest.webmanifest", import.meta.url), "utf8"),
);
const publicDir = new URL("../../public/", import.meta.url);

test("manifest: campos obrigatórios para instalação", () => {
  for (const field of ["name", "short_name", "start_url", "scope", "display", "background_color", "theme_color", "icons"]) {
    assert.ok(manifest[field], field);
  }
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.lang, "pt-BR");
  assert.equal(manifest.theme_color, "#020617");
});

test("manifest: ícones 192, 512 e maskable existem em public/", () => {
  const sizes = manifest.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes("192x192"));
  assert.ok(sizes.includes("512x512"));
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));

  for (const icon of manifest.icons) {
    assert.ok(existsSync(new URL(`.${icon.src}`, publicDir)), icon.src);
  }
  assert.ok(existsSync(new URL("./icons/apple-touch-icon.png", publicDir)));
});

test("index.html: linka o manifest e as meta tags do celular", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /name="theme-color" content="#020617"/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png"/);
  assert.match(html, /apple-mobile-web-app-capable/);
});
