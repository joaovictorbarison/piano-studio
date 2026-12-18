/**
 * Gera os ícones do PWA a partir de public/favicon.svg.
 *
 * Ferramenta de desenvolvimento, não roda em build nem em teste: os PNGs
 * gerados ficam commitados em public/icons/. Usa o Chromium do Playwright
 * (já instalado como devDependency) para desenhar o SVG nos tamanhos exatos.
 *
 * Uso: node scripts/generate-icons.mjs
 */

import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const iconsDir = path.join(root, "public/icons");
const favicon = await readFile(path.join(root, "public/favicon.svg"), "utf8");
const faviconDataUri = `data:image/svg+xml;base64,${Buffer.from(favicon).toString("base64")}`;

/**
 * Tamanho e largura da marca em cada ícone.
 *
 * O maskable fica menor porque o sistema recorta a máscara (círculo, squircle)
 * por cima: a marca precisa caber na zona segura central.
 */
const targets = [
  { file: "icon-192.png", size: 192, mark: 0.68 },
  { file: "icon-512.png", size: 512, mark: 0.68 },
  { file: "icon-maskable-512.png", size: 512, mark: 0.52 },
  { file: "apple-touch-icon.png", size: 180, mark: 0.68 },
];

await mkdir(iconsDir, { recursive: true });

const browser = await chromium.launch();

try {
  for (const target of targets) {
    const page = await browser.newPage({
      viewport: { width: target.size, height: target.size },
      deviceScaleFactor: 1,
    });

    await page.setContent(`<!doctype html>
      <html>
        <body style="margin:0;height:100vh;display:grid;place-items:center;background:#020617">
          <img
            src="${faviconDataUri}"
            alt=""
            style="width:${target.mark * 100}%;height:${target.mark * 100}%;object-fit:contain"
          />
        </body>
      </html>`);

    await page.screenshot({ path: path.join(iconsDir, target.file) });
    await page.close();
    console.log(`public/icons/${target.file}`);
  }
} finally {
  await browser.close();
}
