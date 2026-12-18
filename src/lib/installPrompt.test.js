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
