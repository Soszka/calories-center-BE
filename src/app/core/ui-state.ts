import { DestroyRef, Injectable, Signal, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  Observable,
  catchError,
  combineLatest,
  defer,
  finalize,
  map,
  of,
  startWith,
  switchMap,
  take,
} from 'rxjs';
import { DataChanges, LocalStore } from './storage/local-store';
import { DayKey, DeviceSettings } from './models';
import { isDate, today } from './dates';

interface LoadState<T> {
  value: T | null;
  error: string;
  loading: boolean;
}
export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export function loadView<P, T>(params: Signal<P>, load: (params: P) => Observable<T>): Signal<LoadState<T>> {
  const changes = inject(DataChanges);
  const waiting: LoadState<T> = { value: null, error: '', loading: true };
  return toSignal(
    combineLatest([toObservable(params), changes.events.pipe(startWith(undefined))]).pipe(
      switchMap(([p]) =>
        defer(() => load(p)).pipe(
          map((value) => ({ value, error: '', loading: false })),
          catchError((error: unknown) => of({ value: null, error: messageOf(error), loading: false })),
          startWith(waiting),
        ),
      ),
    ),
    { initialValue: waiting },
  );
}

interface Confirmation {
  title: string;
  text: string;
  label: string;
  accept: () => void;
}
@Injectable({ providedIn: 'root' })
export class Feedback {
  readonly toast = signal<{ text: string; error: boolean } | null>(null);
  readonly confirmation = signal<Confirmation | null>(null);
  readonly busy = signal(false);
  private readonly destroy = inject(DestroyRef);
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    this.destroy.onDestroy(() => clearTimeout(this.timer));
  }
  notify(text: string, error = false): void {
    clearTimeout(this.timer);
    this.toast.set({ text, error });
    this.timer = setTimeout(() => this.toast.set(null), error ? 8500 : 3600);
  }
  confirm(title: string, text: string, label: string, accept: () => void): void {
    this.confirmation.set({ title, text, label, accept });
  }
  accept(): void {
    const action = this.confirmation();
    this.confirmation.set(null);
    action?.accept();
  }
  run<T>(request: Observable<T>, message: string, success?: (value: T) => void): void {
    if (this.busy()) return;
    this.busy.set(true);
    request
      .pipe(
        take(1),
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (value) => {
          this.notify(message);
          success?.(value);
        },
        error: (error: unknown) => this.notify(messageOf(error), true),
      });
  }
}
@Injectable({ providedIn: 'root' })
export class SelectedDay {
  readonly date = signal(today());
  select(date: DayKey): void {
    if (isDate(date)) this.date.set(date);
  }
}
@Injectable({ providedIn: 'root' })
export class DemoSession {
  private readonly store = inject(LocalStore);
  readonly state = loadView(signal(null), () => this.store.read((db) => db.settings));
  update(changes: Partial<DeviceSettings>) {
    return this.store.write((db) => {
      Object.assign(db.settings, changes);
    });
  }
  reset() {
    return this.store.reset();
  }
}
