import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  input,
  output,
  viewChild,
  inject,
} from '@angular/core';
import { DayKey } from '../core/models';
import { isDate, offsetDate, shortDate, today, weekday } from '../core/dates';
import { Feedback } from '../core/ui-state';

@Component({
  selector: 'cc-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: {
    '[class]': "'cc-icon icon-' + name()",
    '[style.--icon-size]': "size() + 'px'",
    'aria-hidden': 'true',
  },
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(20);
}

@Component({
  selector: 'cc-date-picker',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="date-picker">
    <button class="icon-btn" type="button" aria-label="Previous day" (click)="move(-1)">
      <cc-icon name="chevron-left" />
    </button>
    <label class="date-label"
      ><cc-icon name="calendar-days" /><span>{{ label() }}</span>
      <input
        type="date"
        aria-label="Selected date"
        [value]="date()"
        (change)="choose(calendar.value)"
        #calendar
      />
    </label>
    <button class="icon-btn" type="button" aria-label="Next day" (click)="move(1)">
      <cc-icon name="chevron-right" />
    </button>
  </div>`,
})
export class DatePicker {
  readonly date = input.required<DayKey>();
  readonly selected = output<DayKey>();
  readonly label = computed(
    () => (this.date() === today() ? 'Today, ' : '') + weekday(this.date()) + ' ' + shortDate(this.date()),
  );
  move(days: number): void {
    this.selected.emit(offsetDate(this.date(), days));
  }
  choose(date: string): void {
    if (isDate(date)) this.selected.emit(date);
  }
}

@Component({
  selector: 'cc-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    class="meter"
    role="meter"
    [attr.aria-label]="label()"
    aria-valuemin="0"
    aria-valuemax="100"
    [attr.aria-valuenow]="width()"
    [attr.aria-valuetext]="value() == null ? 'No data' : value() + '%'"
    [class]="'meter ' + tone()"
  >
    <span [style.width.%]="width()"></span>
  </div>`,
})
export class Meter {
  readonly value = input<number | null>(null);
  readonly label = input.required<string>();
  readonly tone = input('purple');
  readonly width = computed(() => Math.min(100, Math.max(0, this.value() ?? 0)));
}

@Component({
  selector: 'cc-metric',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<article class="card metric">
    <span [class]="'icon-tile round ' + tone()"><cc-icon [name]="icon()" [size]="24" /></span>
    <div>
      <div class="metric-label">{{ label() }}</div>
      <div class="metric-number" [class]="valueClass()">
        {{ value() }}
        @if (unit() && value() !== '—') {
          <small>{{ unit() }}</small>
        }
      </div>
      @if (note()) {
        <div class="metric-note">{{ note() }}</div>
      }
    </div>
  </article>`,
})
export class Metric {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input.required<string>();
  readonly tone = input('purple');
  readonly valueClass = input('');
  readonly unit = input('');
  readonly note = input('');
}

@Component({
  selector: 'cc-modal',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog
    #dialog
    [class.narrow]="narrow()"
    [attr.aria-label]="title()"
    (cancel)="cancel($event)"
    (click)="backdrop($event)"
  >
    <div class="dialog-wrap">
      <header class="dialog-head">
        <span class="icon-tile purple"><cc-icon [name]="icon()" [size]="25" /></span>
        <div>
          <h2>{{ title() }}</h2>
          @if (description()) {
            <p>{{ description() }}</p>
          }
        </div>
        <button type="button" class="icon-btn close-btn" aria-label="Close dialog" (click)="dismiss.emit()">
          <cc-icon name="x" />
        </button>
      </header>
      @if (feedback.toast(); as note) {
        @if (note.error) {
          <p class="form-error" role="alert">{{ note.text }}</p>
        }
      }
      <ng-content />
    </div>
  </dialog>`,
})
export class Modal implements AfterViewInit, OnDestroy {
  readonly title = input.required<string>();
  readonly icon = input('pencil');
  readonly description = input('');
  readonly narrow = input(false);
  readonly dismiss = output<void>();
  readonly feedback = inject(Feedback);
  private readonly ref = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  ngAfterViewInit(): void {
    this.ref().nativeElement.showModal();
  }
  ngOnDestroy(): void {
    this.ref().nativeElement.close();
  }
  cancel(event: Event): void {
    event.preventDefault();
    this.dismiss.emit();
  }
  backdrop(event: MouseEvent): void {
    const el = this.ref().nativeElement;
    if (event.target !== el) return;
    const rect = el.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      this.dismiss.emit();
  }
}

@Component({
  selector: 'cc-page-state',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="page-state" [attr.role]="error() ? 'alert' : 'status'">
    <cc-icon [name]="error() ? 'circle-alert' : 'loader-circle'" /> {{ error() || 'Loading your workspace…' }}
  </div>`,
})
export class PageState {
  readonly error = input('');
}

@Component({
  selector: 'cc-pager',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<footer class="pager">
    <span>{{ total() ? page() * size() + 1 : 0 }}–{{ last() }} of {{ total() }} {{ noun() }}</span>
    <div class="pager-buttons">
      <button
        class="icon-btn bordered"
        aria-label="Previous page"
        [disabled]="page() === 0"
        (click)="selected.emit(page() - 1)"
      >
        <cc-icon name="chevron-left" [size]="17" />
      </button>
      <span class="page-number" aria-current="page">{{ page() + 1 }}</span><span class="muted"
        >/ {{ pages() }}</span
      >
      <button
        class="icon-btn bordered"
        aria-label="Next page"
        [disabled]="page() + 1 >= pages()"
        (click)="selected.emit(page() + 1)"
      >
        <cc-icon name="chevron-right" [size]="17" />
      </button>
    </div>
  </footer>`,
})
export class Pager {
  readonly total = input.required<number>();
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly noun = input('items');
  readonly selected = output<number>();
  readonly last = computed(() => Math.min(this.total(), (this.page() + 1) * this.size()));
  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
}
