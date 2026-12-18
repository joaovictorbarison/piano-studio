# PWA instalável do Piano Studio — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar o piano-studio um PWA instalável (iOS/Android) que abre offline e atualiza sob controle do usuário.

**Architecture:** Manifest estático em `public/` + meta tags no `index.html`; service worker gerado pelo `vite-plugin-pwa` (Workbox) com precache do shell/áudio e cache sob demanda de partituras; aviso de atualização e dica de instalação como componentes React discretos.

**Tech Stack:** Vite 8, React 19, JS puro, `vite-plugin-pwa@^2` (Workbox), `node --test`, Playwright (já instalado) só para gerar ícones.

**Spec:** `docs/superpowers/specs/2026-12-18-pwa-design.md`

## Global Constraints

- Comentários, docstrings e textos de interface em pt-BR, no estilo do projeto.
- Nenhuma dependência de runtime nova; a única dependência nova é a devDependency `vite-plugin-pwa@^2`.
- `npm test` (node --test) e `npm run build` passam ao fim de cada task.
- O app continua funcionando sem service worker (navegador antigo, modo privado).
- Nenhum dado do Supabase em cache; nenhuma recarga automática da página.
- Cores: fundo e tema `#020617` (slate-950); destaque âmbar.

## Review Focus

- Abrir instalado em modo avião: shell, fontes e áudio vêm do precache; falha do Supabase não derruba a tela.
- Partitura aberta uma vez online e depois aberta offline: vem do cache sob demanda.
- Atualização disponível com som tocando: o aviso aparece, mas nada recarrega até "Atualizar".
- iOS Safari (instruções), Chrome Android (botão), standalone (dica some), "Dispensar" lembrado após recarregar.
- Recarregar em URL desconhecida offline: cai no `index.html` (navigateFallback).
- Navegador sem service worker: app segue funcionando normalmente.

---

### Task 1: Manifest, meta tags e ícones

**Files:**
- Create: `public/manifest.webmanifest`
- Create: `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`, `public/icons/apple-touch-icon.png`
- Create: `scripts/generate-icons.mjs`
- Create: `src/lib/pwaAssets.test.js`
- Modify: `index.html`

**Interfaces:**
- Consumes: `public/favicon.svg` (marca existente).
- Produces: `/manifest.webmanifest` e `/icons/*.png`, referenciados pelo `index.html` e pelo service worker da Task 2.

- [ ] **Step 1: Write the failing test**

`src/lib/pwaAssets.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/pwaAssets.test.js`
Expected: FAIL (`ENOENT` em `public/manifest.webmanifest`).

- [ ] **Step 3: Create `public/manifest.webmanifest`**

```json
{
  "id": "/",
  "name": "12 Notas · Piano Studio",
  "short_name": "12 Notas",
  "description": "Estúdio de piano: prática, teoria e repertório.",
  "lang": "pt-BR",
  "dir": "ltr",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "any",
  "background_color": "#020617",
  "theme_color": "#020617",
  "categories": ["education", "music"],
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

- [ ] **Step 4: Update `index.html`**

Manter as tags existentes; trocar o viewport e acrescentar:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="description" content="Estúdio de piano: prática, teoria e repertório." />
<meta name="theme-color" content="#020617" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="12 Notas" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
```

- [ ] **Step 5: Create `scripts/generate-icons.mjs` and generate the icons**

Script: lê `public/favicon.svg`, abre o Chromium do Playwright (já instalado como devDependency e com browsers nesta máquina), pinta fundo `#020617` e centraliza a marca. Alvos:

| Arquivo | Tamanho | Marca (largura/altura) |
|---|---|---|
| `icon-192.png` | 192 | 68% |
| `icon-512.png` | 512 | 68% |
| `icon-maskable-512.png` | 512 | 52% (dentro da zona segura) |
| `apple-touch-icon.png` | 180 | 68% |

HTML de cada captura (viewport = tamanho exato, `deviceScaleFactor: 1`):

```html
<body style="margin:0;height:100vh;display:grid;place-items:center;background:#020617">
  <img src="data:image/svg+xml;base64,…favicon…" style="width:68%;height:68%;object-fit:contain" />
</body>
```

e `page.screenshot({ path: "public/icons/<arquivo>" })`. O script cria `public/icons/` se faltar e imprime cada arquivo gerado. Rodar: `node scripts/generate-icons.mjs`. Se o Chromium faltar: `npx playwright install chromium`.

- [ ] **Step 6: Run test to verify it passes**

Run: `node --test src/lib/pwaAssets.test.js`
Expected: PASS (3 testes).

- [ ] **Step 7: Verify the manifest in a browser**

Run: `npm run build && npm run preview`
Expected: em Chrome, DevTools → Application → Manifest mostra "12 Notas · Piano Studio", ícones 192/512/maskable e tema `#020617`, sem erros de instalação.

- [ ] **Step 8: Run the whole suite and commit**

```bash
npm test
git add index.html public/manifest.webmanifest public/icons scripts/generate-icons.mjs src/lib/pwaAssets.test.js
git commit -m "feat: manifest, meta tags e ícones do PWA"
```

---

### Task 2: Service worker, precache e aviso de atualização

**Files:**
- Modify: `vite.config.js`
- Modify: `package.json` (devDependency)
- Create: `src/lib/pwaUpdate.js`
- Create: `src/components/UpdatePrompt.jsx`
- Modify: `src/App.jsx` (imports; estado perto de `toast` na linha ~433; effect depois do effect do toast ~486; render junto do `<Toast>` na linha ~2449)

**Interfaces:**
- Consumes: `/manifest.webmanifest` e `/icons/*` (Task 1).
- Produces: `registerPwaUpdates({ onNeedRefresh, onOfflineReady }): Promise<((reloadPage?: boolean) => Promise<void>) | null>` e `UPDATE_CHECK_INTERVAL_MS` em `src/lib/pwaUpdate.js`; componente `UpdatePrompt({ open, onUpdate, onLater })`.

- [ ] **Step 1: Install the dev dependency**

Run: `npm install -D vite-plugin-pwa`
Expected: `vite-plugin-pwa@^2` em `devDependencies` (suporta Vite 8).

- [ ] **Step 2: Configure the plugin in `vite.config.js`**

```js
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wav,webmanifest}'],
        globIgnores: ['**/scores/**', '**/pdfjs-wasm/**'],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/scores\//,
            handler: 'CacheFirst',
            options: { cacheName: 'scores', expiration: { maxEntries: 200 } },
          },
          {
            urlPattern: /\/pdfjs-wasm\//,
            handler: 'CacheFirst',
            options: { cacheName: 'pdfjs-wasm', expiration: { maxEntries: 20 } },
          },
          {
            urlPattern: ({ sameOrigin }) => !sameOrigin,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
})
```

O manifest é estático (Task 1), por isso `manifest: false`; o registro é manual, por isso `injectRegister: false`. O cache `NetworkOnly` de tudo que é de outra origem cobre Supabase, YouTube e embeds.

- [ ] **Step 3: Create `src/lib/pwaUpdate.js`**

```js
/**
 * Registro do service worker e aviso de atualização.
 *
 * Só roda em produção (build): em desenvolvimento o Vite serve o app
 * sem cache e nada aqui acontece.
 */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export async function registerPwaUpdates({ onNeedRefresh, onOfflineReady } = {}) {
  if (!import.meta.env.PROD) return null;

  const { registerSW } = await import("virtual:pwa-register");

  let updateSW;
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => onNeedRefresh?.(updateSW),
    onOfflineReady: () => onOfflineReady?.(),
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkForUpdate = () => {
        registration.update().catch(() => {});
      };
      setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkForUpdate();
      });
    },
  });

  return updateSW;
}
```

- [ ] **Step 4: Create `src/components/UpdatePrompt.jsx`**

`export function UpdatePrompt({ open, onUpdate, onLater })`, retornando `null` quando `!open`. Segue o visual do `Toast` (`src/components/ui.jsx:291`): contêiner fixo `bottom-24 md:bottom-8`, `role="status"`, cartão `rounded-2xl border border-amber-500/30 bg-slate-900/95 px-4 py-3 shadow-2xl backdrop-blur`, ícone `RefreshCw` âmbar.

Textos exatos:
- título: "Nova versão disponível"
- explicação: "Atualize quando quiser — nada recarrega sozinho."
- botão primário: "Atualizar" → `onUpdate`
- botão secundário (`variant="ghost"`): "Depois" → `onLater`
- fechar: `aria-label="Fechar aviso"` → `onLater`

- [ ] **Step 5: Wire it into `src/App.jsx`**

Importar `UpdatePrompt` e `registerPwaUpdates`. Perto do estado do toast: `const [pwaUpdate, setPwaUpdate] = useState(null);`. Depois do effect do toast:

```js
useEffect(() => {
  registerPwaUpdates({
    onNeedRefresh: (updateSW) => setPwaUpdate(() => updateSW),
  });
}, []);
```

Junto do `<Toast …>`:

```jsx
<UpdatePrompt
  open={Boolean(pwaUpdate)}
  onUpdate={() => pwaUpdate?.(true)}
  onLater={() => setPwaUpdate(null)}
/>
```

- [ ] **Step 6: Build and verify the precache**

Run: `npm run build`

Expected: `dist/sw.js` gerado. Verificar:

```bash
node -e "const fs=require('fs');const sw=fs.readFileSync('dist/sw.js','utf8');for(const f of ['audio/drums','audio/piano','manifest.webmanifest','bravura.woff2']) if(!sw.includes(f)) throw new Error('falta no precache: '+f);for(const f of ['sapo-cururu.pdf','qcms_bg.wasm']) if(sw.includes(f)) throw new Error('não deveria precachear: '+f);console.log('precache ok')"
```

Expected: `precache ok`.

- [ ] **Step 7: Verify offline by hand**

Run: `npm run preview`, abrir no Chrome.
Expected:
- Application → Service Workers mostra `sw.js` ativado.
- Marcando "Offline" no DevTools e recarregando: o app abre e toca (áudio do precache); uma partitura aberta uma vez online abre offline; recarregar em uma URL desconhecida (ex.: `/qualquer`) cai no app; chamadas ao Supabase falham com aviso, sem derrubar a tela.
- Com o app aberto, rodar `npm run build` de novo: em até um minuto (ou ao voltar o foco) aparece "Nova versão disponível", e a página só recarrega depois de tocar "Atualizar".
- Em janela privada (sem service worker): o app abre e funciona normalmente.

- [ ] **Step 8: Run tests/lint and commit**

```bash
npm test && npm run lint
git add package.json package-lock.json vite.config.js src/lib/pwaUpdate.js src/components/UpdatePrompt.jsx src/App.jsx
git commit -m "feat: service worker com precache e aviso de atualização"
```

---

### Task 3: Dica de instalação

**Files:**
- Create: `src/lib/installHint.js`
- Create: `src/lib/installHint.test.js`
- Create: `src/lib/installPrompt.js`
- Create: `src/lib/installPrompt.test.js`
- Create: `src/components/InstallHint.jsx`
- Modify: `src/main.jsx` (capturar o convite de instalação no início)
- Modify: `src/screens/SettingsScreen.jsx` (import; renderizar logo após o `<PageHeader …>` que termina na linha ~139)

**Interfaces:**
- Produces em `src/lib/installHint.js`:
  - `INSTALL_HINT_KEY: string` = `"12notas:install-hint"`
  - `installHintMode({ standalone, dismissed, isIOS, canPrompt }): "hidden" | "ios" | "prompt"`
  - `isStandaloneDisplay(win = globalThis): boolean`
  - `isIOSSafari(nav = globalThis.navigator): boolean`
  - `readInstallHintDismissed(storage?): boolean`
  - `dismissInstallHint(storage?): void`
- Produces em `src/lib/installPrompt.js`:
  - `INSTALL_PROMPT_EVENT: string` = `"installpromptavailable"`
  - `captureInstallPrompt(win = globalThis): void`
  - `getInstallPrompt(): Event | null`
  - `consumeInstallPrompt(): Event | null`
- Produces: componente `InstallHint()` (sem props) em `src/components/InstallHint.jsx`.

- [ ] **Step 1: Write the failing test**

`src/lib/installHint.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  INSTALL_HINT_KEY,
  dismissInstallHint,
  installHintMode,
  isIOSSafari,
  isStandaloneDisplay,
  readInstallHintDismissed,
} from "./installHint.js";

test("installHintMode: escondido quando instalado ou dispensado", () => {
  assert.equal(installHintMode({ standalone: true, canPrompt: true, isIOS: true }), "hidden");
  assert.equal(installHintMode({ dismissed: true, canPrompt: true, isIOS: true }), "hidden");
});

test("installHintMode: botão quando o navegador oferece instalação", () => {
  assert.equal(installHintMode({ canPrompt: true, isIOS: true }), "prompt");
});

test("installHintMode: instruções no iOS sem prompt", () => {
  assert.equal(installHintMode({ isIOS: true }), "ios");
});

test("installHintMode: escondido em navegador sem prompt e sem iOS", () => {
  assert.equal(installHintMode({}), "hidden");
});

test("isIOSSafari: reconhece iPhone/iPad e rejeita outros navegadores do iOS", () => {
  const iphone = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", platform: "iPhone", maxTouchPoints: 5 };
  assert.equal(isIOSSafari(iphone), true);
  assert.equal(isIOSSafari({ ...iphone, userAgent: `${iphone.userAgent} CriOS/120` }), false);
  assert.equal(isIOSSafari({ userAgent: "Mozilla/5.0 (Linux; Android 14)", platform: "Linux", maxTouchPoints: 5 }), false);
  assert.equal(isIOSSafari({ userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel", maxTouchPoints: 5 }), true);
});

test("isStandaloneDisplay: display-mode standalone ou navigator.standalone", () => {
  const mq = (matches) => ({ matchMedia: () => ({ matches }), navigator: {} });
  assert.equal(isStandaloneDisplay(mq(true)), true);
  assert.equal(isStandaloneDisplay(mq(false)), false);
  assert.equal(isStandaloneDisplay({ matchMedia: () => ({ matches: false }), navigator: { standalone: true } }), true);
  assert.equal(isStandaloneDisplay({}), false);
});

test("dispensa: lê e grava no storage, tolerando storage indisponível", () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };

  assert.equal(readInstallHintDismissed(storage), false);
  dismissInstallHint(storage);
  assert.equal(storage.getItem(INSTALL_HINT_KEY), "1");
  assert.equal(readInstallHintDismissed(storage), true);

  const broken = { getItem() { throw new Error("privado"); }, setItem() { throw new Error("privado"); } };
  assert.equal(readInstallHintDismissed(broken), false);
  assert.doesNotThrow(() => dismissInstallHint(broken));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/installHint.test.js`
Expected: FAIL (módulo `./installHint.js` não existe).

- [ ] **Step 3: Implement `src/lib/installHint.js`**

Regras exatas:

```js
export const INSTALL_HINT_KEY = "12notas:install-hint";

export function installHintMode({ standalone = false, dismissed = false, isIOS = false, canPrompt = false } = {}) {
  if (standalone || dismissed) return "hidden";
  if (canPrompt) return "prompt";
  if (isIOS) return "ios";
  return "hidden";
}

export function isStandaloneDisplay(win = globalThis) {
  const matches = win.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  return matches || win.navigator?.standalone === true;
}

export function isIOSSafari(nav = globalThis.navigator) {
  const ua = nav?.userAgent ?? "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (nav?.platform === "MacIntel" && (nav?.maxTouchPoints ?? 0) > 1);
  return isIOS && !/CriOS|FxiOS|EdgiOS/.test(ua);
}
```

`readInstallHintDismissed(storage = defaultStorage())` devolve `storage?.getItem(INSTALL_HINT_KEY) === "1"` dentro de `try/catch`; `dismissInstallHint` grava `"1"`, ignorando falha. `defaultStorage()` tenta `globalThis.localStorage` e devolve `null` se o acesso lançar.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/installHint.test.js`
Expected: PASS (6 testes).

- [ ] **Step 5: Write the failing test for the install prompt**

`src/lib/installPrompt.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import {
  INSTALL_PROMPT_EVENT,
  captureInstallPrompt,
  consumeInstallPrompt,
  getInstallPrompt,
} from "./installPrompt.js";

test("installPrompt: captura o evento e avisa quem está ouvindo", () => {
  const win = new EventTarget();
  let available = 0;
  win.addEventListener(INSTALL_PROMPT_EVENT, () => available++);

  captureInstallPrompt(win);
  const event = new Event("beforeinstallprompt");
  win.dispatchEvent(event);

  assert.equal(getInstallPrompt(), event);
  assert.equal(available, 1);

  assert.equal(consumeInstallPrompt(), event);
  assert.equal(getInstallPrompt(), null);
});

test("installPrompt: app instalado limpa o convite", () => {
  const win = new EventTarget();
  captureInstallPrompt(win);
  win.dispatchEvent(new Event("beforeinstallprompt"));
  win.dispatchEvent(new Event("appinstalled"));

  assert.equal(getInstallPrompt(), null);
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `node --test src/lib/installPrompt.test.js`
Expected: FAIL (módulo `./installPrompt.js` não existe).

- [ ] **Step 7: Implement `src/lib/installPrompt.js`**

O `beforeinstallprompt` dispara uma única vez, cedo, antes de a tela de Configurações montar; por isso guardamos o evento no início do app.

```js
/**
 * Guarda o convite de instalação do Chrome.
 *
 * O evento `beforeinstallprompt` só pode ser usado uma vez e chega antes
 * da tela que mostra a dica. Capturamos no início e a dica consulta aqui.
 */
export const INSTALL_PROMPT_EVENT = "installpromptavailable";

let deferredPrompt = null;

export function captureInstallPrompt(win = globalThis) {
  win.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    win.dispatchEvent(new Event(INSTALL_PROMPT_EVENT));
  });
  win.addEventListener("appinstalled", () => {
    deferredPrompt = null;
  });
}

export function getInstallPrompt() {
  return deferredPrompt;
}

export function consumeInstallPrompt() {
  const prompt = deferredPrompt;
  deferredPrompt = null;
  return prompt;
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `node --test src/lib/installPrompt.test.js`
Expected: PASS (2 testes).

- [ ] **Step 9: Capture the prompt at startup in `src/main.jsx`**

Importar `captureInstallPrompt` de `./lib/installPrompt.js` e chamar `captureInstallPrompt()` antes de `createRoot(...)`.

- [ ] **Step 10: Create `src/components/InstallHint.jsx`**

`export function InstallHint()`:

- estado: `promptEvent` (inicial de `getInstallPrompt()`), `dismissed` (inicial de `readInstallHintDismissed()`);
- effect: escuta `INSTALL_PROMPT_EVENT` em `window` e atualiza com `getInstallPrompt()`; no `appinstalled`, dispensa; cleanup remove os dois;
- `const mode = installHintMode({ standalone: isStandaloneDisplay(), dismissed, isIOS: isIOSSafari(), canPrompt: Boolean(promptEvent) })`;
- `mode === "hidden"` → `null`;
- renderiza `<Card className="mt-3">` com título "Instalar no celular":
  - `mode === "ios"`: "No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início." com o ícone `Share` (lucide);
  - `mode === "prompt"`: `<Button>` "Instalar app" com ícone `Download`, que chama `await promptEvent.prompt()`, depois `consumeInstallPrompt()` e `setPromptEvent(null)`, e dispensa;
  - botão de fechar com `aria-label="Dispensar dica de instalação"` chamando `dismissInstallHint()` + `setDismissed(true)`.

- [ ] **Step 11: Render it in `SettingsScreen`**

Importar `InstallHint` de `../components/InstallHint.jsx` e renderizar `<InstallHint />` entre o `<PageHeader … />` (linha ~139) e o primeiro `<Card>` (linha ~141).

- [ ] **Step 12: Verify in the browser**

Run: `npm run dev`
Expected: em Configurações, no celular: Android Chrome mostra "Instalar app"; iOS Safari mostra as instruções; aberto como app instalado, nada aparece; depois de dispensar, nada reaparece ao recarregar.

- [ ] **Step 13: Run tests/lint and commit**

```bash
npm test && npm run lint
git add src/lib/installHint.js src/lib/installHint.test.js src/lib/installPrompt.js src/lib/installPrompt.test.js src/components/InstallHint.jsx src/main.jsx src/screens/SettingsScreen.jsx
git commit -m "feat: dica de instalação do PWA nas configurações"
```

---

### Task 4: Tela cheia no celular (safe areas e altura dinâmica)

**Files:**
- Modify: `src/App.jsx` (shell em ~2423; `MobileHeader` em ~2559)

**Interfaces:**
- Consumes: `viewport-fit=cover` (Task 1).
- Produces: nada para outras tasks.

- [ ] **Step 1: Ajustar o shell**

- Linha ~2423: `min-h-screen` → `min-h-dvh`.
- `MobileHeader` (~2559): trocar `px-4 py-3` por `pb-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))]`, mantendo `sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur md:hidden`.
- `MobileNav` (~2601) já usa `env(safe-area-inset-bottom)`; acrescentar em `style` `paddingLeft: "env(safe-area-inset-left)"` e `paddingRight: "env(safe-area-inset-right)"`.

- [ ] **Step 2: Verify on the phone**

Run: `npm run build && npm run preview` (acessar pelo celular na mesma rede, ou deploy de preview)
Expected: instalado no iPhone e no Android, o header não fica sob a barra de status, a barra inferior não fica sob o indicador de home, e o conteúdo rola até o fim (sem corte).

- [ ] **Step 3: Run tests/build and commit**

```bash
npm test && npm run build
git add src/App.jsx
git commit -m "fix: safe areas e altura dinâmica em tela cheia no celular"
```

---

## Verificação final (manual, no aparelho)

Instalar pelo Safari (iOS) e pelo Chrome (Android); abrir em modo avião; tocar um exercício com áudio; abrir uma partitura já visitada; voltar online; publicar uma versão nova e conferir o aviso "Nova versão disponível" sem recarga automática.
