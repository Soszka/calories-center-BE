import { DestroyRef, Injectable, inject } from '@angular/core';
import { Observable, Subject, defer, from, of } from 'rxjs';
import { Database } from '../models';
import { demoData } from './demo-data';
import { VersionedStorage, storageKey } from './versioned-storage';

@Injectable({ providedIn: 'root' })
export class DataChanges {
  private readonly changes = new Subject<void>();
  readonly events = this.changes.asObservable();
  notify(): void {
    this.changes.next();
  }
}

@Injectable({ providedIn: 'root' })
export class LocalStore {
  private readonly changes = inject(DataChanges);
  private pendingWrite: Promise<void> = Promise.resolve();
  private get storage(): VersionedStorage {
    try {
      return new VersionedStorage(window.localStorage, demoData);
    } catch {
      throw new Error('Allow browser storage to open this local workspace.');
    }
  }

  constructor() {
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) this.changes.notify();
    };
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
  }

  read<T>(select: (db: Database) => T): Observable<T> {
    return defer(() => of(select(this.storage.read())));
  }

  write<T>(change: (db: Database) => T | Promise<T>): Observable<T> {
    return defer(() =>
      from(
        this.exclusive(async () => {
          const storage = this.storage;
          const draft = storage.read();
          const result = await change(draft);
          storage.save(draft);
          this.changes.notify();
          return result;
        }),
      ),
    );
  }

  reset(): Observable<void> {
    return defer(() =>
      from(
        this.exclusive(async () => {
          this.storage.reset();
          this.changes.notify();
        }),
      ),
    );
  }

  private exclusive<T>(operation: () => Promise<T>): Promise<T> {
    if (navigator.locks) return navigator.locks.request(storageKey, operation);
    const result = this.pendingWrite.then(operation);
    this.pendingWrite = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}
