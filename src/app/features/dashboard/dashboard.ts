import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { DashboardApi } from '../../core/data-access/dashboard.api';
import { EnergyRecord } from '../../core/models';
import { SelectedDay, loadView } from '../../core/ui-state';
import { DatePicker, Icon, Meter, Metric, PageState } from '../../shared/ui';
import { numberText, percent, signed } from '../../shared/format';
import { BalanceChart } from './balance-chart';

@Injectable()
export class DashboardService {
  private readonly api = inject(DashboardApi);
  readonly selected = inject(SelectedDay);
  readonly view = loadView(this.selected.date, (date) => this.api.getSummary(date));
}
@Component({
  selector: 'cc-dashboard',
  providers: [DashboardService],
  imports: [DatePicker, Icon, Metric, Meter, PageState, BalanceChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  readonly service = inject(DashboardService);
  readonly fmt = numberText;
  readonly signed = signed;
  readonly percent = percent;
  readonly macros = [
    { key: 'protein', name: 'Protein', tone: 'purple' },
    { key: 'carbs', name: 'Carbs', tone: 'blue' },
    { key: 'fat', name: 'Fat', tone: 'green' },
  ] as const;
  readonly shortTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
  energyLabel(energy?: EnergyRecord | null): string {
    if (!energy) return 'No energy record';
    return (
      (energy.source === 'demo' ? 'Demo energy' : 'Manual update') +
      ' · ' +
      this.shortTime.format(new Date(energy.updatedAt))
    );
  }
}
