// Vitest exposes the active jsdom instance. Select its per-test browser storage
// explicitly because Node 26 also defines a process-wide localStorage accessor.
declare const jsdom: { window: Pick<Window, 'localStorage'> };
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: jsdom.window.localStorage,
});
