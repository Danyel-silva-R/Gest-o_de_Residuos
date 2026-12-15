const script = '/mockServiceWorker.js';
export async function prepareSimulation(enabled: boolean) {
  const sw = navigator.serviceWorker;
  if (!sw) {
    if (enabled) throw new Error('Simulação indisponível.');
    return;
  }
  const scope = new URL('/', location.origin).href;
  const registration = (await sw.getRegistrations()).find((item) => item.scope === scope);
  if (registration) {
    const workers = [registration.active, registration.installing, registration.waiting].filter(
      (item) => item !== null,
    );
    if (!workers.length || workers.some((item) => item.scriptURL !== location.origin + script)) {
      if (enabled) throw new Error('Escopo já ocupado.');
      return;
    }
    if (!enabled) {
      await registration.unregister();
      return;
    }
  }
  if (!enabled) return;
  const [{ setupWorker }, { healthHandler }] = await Promise.all([
    import('msw/browser'),
    import('./handlers/health'),
  ]);
  const worker = setupWorker(healthHandler(new URLSearchParams(location.search).get('scenario')));
  await worker.start({ serviceWorker: { url: script }, quiet: true, onUnhandledRequest: 'bypass' });
}
