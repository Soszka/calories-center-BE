import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { WeightRow } from '../../core/data-access/analytics.api';
import { pageOf } from '../../core/domain/catalog';
import { formatDate } from '../../core/dates';
import { Feedback } from '../../core/ui-state';
import { Icon, Pager } from '../../shared/ui';
import { numberText, signed } from '../../shared/format';
import { AnalyticsService } from './analytics.service';

@Component({
  selector: 'cc-weight-history',
  imports: [Icon, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="card panel">
    <div class="panel-head">
      <h2>Weight history</h2>
      <button class="btn primary" (click)="edit.emit(null)">
        <cc-icon name="plus" [size]="17" />Add weight
      </button>
    </div>
    <div class="scroller">
      <table>
        <thead>
          <tr>
            @for (column of columns; track column.key) {
              <th
                [attr.aria-sort]="
                  order().key === column.key ? (order().asc ? 'ascending' : 'descending') : null
                "
              >
                <button (click)="sort(column.key)">
                  {{ column.label }}<cc-icon name="arrow-up-down" [size]="12" />
                </button>
              </th>
            }
            <th class="right">Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (w of page().items; track w.id) {
            <tr>
              <td>{{ date(w.date) }}</td>
              <td class="num">
                <strong>{{ fmt(w.kg, 2) }}</strong>
              </td>
              <td class="num" [class.positive]="w.change !== null && w.change < 0">
                {{ signed(w.change, 2) }} {{ w.change === null ? '' : 'kg' }}
              </td>
              <td class="right">
                <button
                  class="icon-btn"
                  [attr.aria-label]="'Edit weight for ' + date(w.date)"
                  (click)="edit.emit(w)"
                >
                  <cc-icon name="pencil" [size]="16" />
                </button>
                <button
                  class="icon-btn"
                  [attr.aria-label]="'Delete weight for ' + date(w.date)"
                  (click)="remove(w)"
                >
                  <cc-icon name="trash-2" [size]="16" />
                </button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="4" class="muted">No measurements in this period.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    @if (rows().length > 5) {
      <cc-pager
        noun="measurements"
        [size]="page().size"
        [page]="page().page"
        [total]="page().total"
        (selected)="index.set($event)"
      />
    }
  </section>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    table {
      min-width: 450px;
    }
    td {
      padding-block: 6px;
    }
    .right {
      text-align: right;
    }
    th:first-child {
      border-radius: 8px 0 0 8px;
    }
    th:last-child {
      border-radius: 0 8px 8px 0;
    }
  `,
})
export class WeightHistory {
  readonly rows = input.required<WeightRow[]>();
  readonly edit = output<WeightRow | null>();
  readonly feedback = inject(Feedback);
  private readonly service = inject(AnalyticsService);
  readonly fmt = numberText;
  readonly signed = signed;
  readonly date = formatDate;
  readonly columns = [
    { key: 'date', label: 'Date' },
    { key: 'kg', label: 'Weight (kg)' },
    { key: 'change', label: 'Change' },
  ] as const;
  readonly order = signal<{ key: 'date' | 'kg' | 'change'; asc: boolean }>({ key: 'date', asc: false });
  readonly index = signal(0);
  readonly page = computed(() => {
    const { key, asc } = this.order();
    const sorted = [...this.rows()].sort((a, b) => {
      const comparison =
        key === 'date' ? a.date.localeCompare(b.date) : (a[key] ?? -Infinity) - (b[key] ?? -Infinity);
      return (asc ? comparison : -comparison) || b.date.localeCompare(a.date);
    });
    return pageOf(sorted, this.index(), 5);
  });
  sort(key: 'date' | 'kg' | 'change'): void {
    this.order.set({ key, asc: this.order().key === key ? !this.order().asc : true });
    this.index.set(0);
  }
  remove(w: WeightRow): void {
    this.feedback.confirm(
      'Delete weight measurement?',
      'Remove ' + w.kg + ' kg recorded on ' + formatDate(w.date) + '?',
      'Delete weight',
      () => this.feedback.run(this.service.deleteWeight(w.id), 'Measurement deleted.'),
    );
  }
}
