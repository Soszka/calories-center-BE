import { Database } from '../models';
import { isDatabase } from './schema';

export const storageKey = 'calories-center.data';
type StorageAccess = Pick<Storage, 'getItem' | 'setItem'>;

export class VersionedStorage {
  constructor(
    private readonly storage: StorageAccess,
    private readonly seed: () => Database,
  ) {}

  read(): Database {
    let raw: string | null;
    try {
      raw = this.storage.getItem(storageKey);
    } catch {
      throw new Error('Browser storage is unavailable. Allow local storage and try again.');
    }
    if (raw === null) return this.reset();
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error('The saved workspace contains unreadable JSON. Restore your backup or reset the demo.');
    }
    if (!isDatabase(value))
      throw new Error('The saved workspace has an unsupported version or invalid records.');
    return value;
  }

  save(data: Database): void {
    try {
      this.storage.setItem(storageKey, JSON.stringify(data));
    } catch {
      throw new Error('Could not save your changes. Check browser storage permissions and available space.');
    }
  }

  reset(): Database {
    const data = this.seed();
    this.save(data);
    return data;
  }
}
