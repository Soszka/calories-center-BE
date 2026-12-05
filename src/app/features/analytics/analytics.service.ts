import { Injectable, computed, inject, signal } from '@angular/core';
import { AnalyticsApi, Range } from '../../core/data-access/analytics.api';
import { WeightApi } from '../../core/data-access/contracts';
import { WeightInput } from '../../core/models';
import { loadView } from '../../core/ui-state';

@Injectable()
export class AnalyticsService {
  private readonly analytics = inject(AnalyticsApi);
  private readonly weights = inject(WeightApi);
  readonly range = signal<Range>(30);
  readonly weeks = signal<1 | 4>(4);
  readonly view = loadView(
    computed(() => ({ range: this.range(), weeks: this.weeks() })),
    (q) => this.analytics.getSummary(q),
  );
  getWeights() {
    return this.weights.getWeights();
  }
  saveWeight(id: string | null, input: WeightInput, replaceId?: string) {
    return this.weights.saveWeight(id, input, replaceId);
  }
  deleteWeight(id: string) {
    return this.weights.deleteWeight(id);
  }
  report(from: string, to: string) {
    return this.analytics.exportReport(from, to);
  }
}
