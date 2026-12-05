import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Range } from '../../core/data-access/analytics.api';
import { Weight } from '../../core/models';
import { formatDate } from '../../core/dates';
import { Icon, Meter, Metric, PageState } from '../../shared/ui';
import { numberText, signed } from '../../shared/format';
import { AnalyticsService } from './analytics.service';
import { WeightChart } from './weight-chart';
import { WeightHistory } from './weight-history';
import { ReportEditor, WeightEditor } from './analytics-editors';

@Component({
  selector: 'cc-analytics',
  providers: [AnalyticsService],
  imports: [Icon, Meter, Metric, PageState, WeightChart, WeightHistory, ReportEditor, WeightEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './analytics.html',
  styleUrl: './analytics.scss',
})
export class Analytics {
  readonly service = inject(AnalyticsService);
  readonly dialog = signal<{ kind: 'weight'; item: Weight | null } | { kind: 'report' } | null>(null);
  readonly fmt = numberText;
  readonly signed = signed;
  readonly date = formatDate;
  readonly ranges: { value: Range; label: string }[] = [
    { value: 7, label: 'Last 7 days' },
    { value: 30, label: 'Last 30 days' },
    { value: 90, label: 'Last 90 days' },
    { value: 'all', label: 'All time' },
  ];
}
