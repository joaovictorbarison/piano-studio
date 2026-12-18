/**
 * Guarda o convite de instalação do Chrome.
 *
 * O evento `beforeinstallprompt` só pode ser usado uma vez e chega antes
 * da tela que mostra a dica. Capturamos no início e a dica consulta aqui.
 */

/** Aviso de que o convite ficou disponível depois da captura. */
export const INSTALL_PROMPT_EVENT = "installpromptavailable";

let deferredPrompt = null;

/**
 * Começa a guardar o convite de instalação.
 *
 * @param {Window} [win]
 */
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

/**
 * Convite guardado, se houver.
 *
 * @returns {Event | null}
 */
export function getInstallPrompt() {
  return deferredPrompt;
}

/**
 * Entrega o convite e o descarta: cada evento só pode ser usado uma vez.
 *
 * @returns {Event | null}
 */
export function consumeInstallPrompt() {
  const prompt = deferredPrompt;
  deferredPrompt = null;
  return prompt;
}
