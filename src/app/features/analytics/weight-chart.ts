import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { Weight } from '../../core/models';
import { Trend, trendValue } from '../../core/domain/progress';
import { dayNumber, formatDate, shortDate } from '../../core/dates';
import { chartScale, tickStep } from '../../shared/chart-scale';
import { numberText } from '../../shared/format';

@Component({
  selector: 'cc-weight-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './weight-chart.html',
  styleUrl: './weight-chart.scss',
})
export class WeightChart {
  readonly weights = input.required<Weight[]>();
  readonly trend = input<Trend | null>(null);
  readonly active = signal('');
  readonly fmt = numberText;
  readonly short = shortDate;
  readonly date = formatDate;
  readonly chart = computed(() => {
    const rows = this.weights();
    if (!rows.length) return null;
    const first = rows[0],
      last = rows[rows.length - 1],
      trend = this.trend();
    const trendEnds = trend ? [trendValue(trend, first.date), trendValue(trend, last.date)] : [];
    const values = [...rows.map((row) => row.kg), ...trendEnds];
    const min = Math.min(...values),
      max = Math.max(...values),
      step = Math.max(0.1, tickStep(max - min || 0.5));
    const scale = chartScale(min - 0.15 * step, max + 0.15 * step, step);
    const span = dayNumber(last.date) - dayNumber(first.date);
    const points = rows.map((row) => ({
      ...row,
      x: span ? (100 * (dayNumber(row.date) - dayNumber(first.date))) / span : 50,
      y: scale.position(row.kg),
    }));
    const path = points.map((point, i) => (i ? 'L' : 'M') + point.x + ',' + point.y).join(' ');
    const labels = points.filter(
      (_, i) =>
        i === 0 ||
        i === Math.round((points.length - 1) / 3) ||
        i === Math.round((2 * (points.length - 1)) / 3) ||
        i === points.length - 1,
    );
    return {
      points,
      labels,
      scale,
      path,
      area: path + ' L' + points[points.length - 1].x + ',100 L' + points[0].x + ',100 Z',
      trendLine: trend
        ? 'M0,' + scale.position(trendEnds[0]) + ' L100,' + scale.position(trendEnds[1])
        : null,
    };
  });
  readonly selected = computed(
    () => this.chart()?.points.find((point) => point.id === this.active()) ?? this.chart()?.points.at(-1),
  );
}
