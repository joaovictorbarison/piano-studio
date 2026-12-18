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
