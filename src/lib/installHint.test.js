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
