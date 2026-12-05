import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BalancePoint } from '../../core/data-access/dashboard.api';
import { formatDate, shortDate, weekday } from '../../core/dates';
import { chartScale, tickStep } from '../../shared/chart-scale';
import { numberText, signed } from '../../shared/format';

@Component({
  selector: 'cc-balance-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (model(); as chart) {
      <div class="chart" role="group" aria-label="Daily energy balance in kilocalories">
        <div class="axis-title">Balance (kcal)</div>
        <div class="plot">
          @for (tick of chart.scale.ticks; track tick.value) {
            <div class="gridline" [class.baseline]="tick.value === 0" [style.top.%]="tick.y">
              <span>{{ fmt(tick.value) }}</span>
            </div>
          }
          <div class="columns">
            @for (bar of chart.bars; track bar.date) {
              <div
                class="column"
                role="img"
                [attr.aria-label]="
                  date(bar.date) + ', ' + (bar.value === null ? 'no data' : signed(bar.value) + ' kcal')
                "
                [title]="
                  date(bar.date) + ' · ' + (bar.value === null ? 'No data' : signed(bar.value) + ' kcal')
                "
              >
                @if (bar.value !== null) {
                  <div
                    class="bar"
                    [class.below]="bar.value < 0"
                    [style.top.%]="bar.top"
                    [style.height.%]="bar.height"
                  ></div>
                  <b class="bar-label" [class.below]="bar.value < 0" [style.top.%]="bar.labelY">{{
                    signed(bar.value)
                  }}</b>
                } @else {
                  <span class="missing" [style.top.%]="chart.zero">—</span>
                }
                <div class="day">
                  {{ weekday(bar.date) }}<small>{{ short(bar.date) }}</small>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    } @else {
      <div class="empty">No recorded energy balances for these seven days.</div>
    }`,
  styleUrl: './balance-chart.scss',
})
export class BalanceChart {
  readonly points = input.required<BalancePoint[]>();
  readonly fmt = numberText;
  readonly signed = signed;
  readonly weekday = weekday;
  readonly short = shortDate;
  readonly date = formatDate;
  readonly model = computed(() => {
    const values = this.points().flatMap((p) => (p.value === null ? [] : [p.value]));
    if (!values.length) return null;
    const min = Math.min(0, ...values),
      max = Math.max(0, ...values);
    const step = Math.max(1, tickStep(max - min || 100, 4));
    const scale = chartScale(min - (min < 0 ? step * 0.2 : 0), max + (max > 0 ? step * 0.2 : 0), step);
    const zero = scale.position(0);
    return {
      scale,
      zero,
      bars: this.points().map((p) => {
        const y = scale.position(p.value ?? 0);
        return { ...p, top: Math.min(zero, y), height: Math.abs(zero - y), labelY: y };
      }),
    };
  });
}
