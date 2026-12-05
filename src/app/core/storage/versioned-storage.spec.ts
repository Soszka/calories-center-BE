import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demoData } from './demo-data';
import { VersionedStorage, storageKey } from './versioned-storage';

describe('versioned local storage', () => {
  const seed = vi.fn(() => demoData('2026-12-01'));
  let store: VersionedStorage;
  beforeEach(() => {
    localStorage.removeItem(storageKey);
    seed.mockClear();
    store = new VersionedStorage(localStorage, seed);
  });
  it('initializes once and round-trips edits through a new adapter instance', () => {
    const db = store.read();
    db.profile.name = 'Edited';
    db.settings.dark = true;
    store.save(db);
    const restored = new VersionedStorage(localStorage, seed).read();
    expect(seed).toHaveBeenCalledTimes(1);
    expect(restored.profile.name).toBe('Edited');
    expect(restored.settings.dark).toBe(true);
  });
  it.each(['{', '{"version":99}', '{"version":1,"days":[]}'])(
    'preserves invalid or unsupported source data %s',
    (raw) => {
      localStorage.setItem(storageKey, raw);
      expect(() => store.read()).toThrow();
      expect(localStorage.getItem(storageKey)).toBe(raw);
      expect(seed).not.toHaveBeenCalled();
    },
  );
  it('rejects a damaged nested nutrient value', () => {
    const db = store.read();
    const raw = JSON.stringify(db).replace('"kcal":379', '"kcal":"bad"');
    localStorage.setItem(storageKey, raw);
    expect(() => store.read()).toThrow(/invalid/);
  });
  it('reports a write failure and leaves the previous record intact', () => {
    const saved = store.read();
    const original = localStorage.getItem(storageKey);
    const failing = new VersionedStorage(
      {
        getItem: (key) => localStorage.getItem(key),
        setItem: () => {
          throw new Error('quota');
        },
      },
      seed,
    );
    saved.profile.name = 'Unsaved';
    expect(() => failing.save(saved)).toThrow(/could not save/i);
    expect(localStorage.getItem(storageKey)).toBe(original);
  });
  it('resets explicitly and preserves keys belonging to other applications', () => {
    const db = store.read();
    db.products = [];
    store.save(db);
    localStorage.setItem('test-other-app', 'keep');
    expect(store.reset().products.length).toBeGreaterThan(0);
    expect(localStorage.getItem('test-other-app')).toBe('keep');
    localStorage.removeItem('test-other-app');
  });
});
