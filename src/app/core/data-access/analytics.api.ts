import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, throwError } from 'rxjs';
import { DayKey, Goal, Weight } from '../models';
import { isDate, offsetDate, today } from '../dates';
import {
  Trend,
  byDate,
  estimatedDate,
  goalOn,
  goalProgress,
  weeklyStats,
  weightTrend,
} from '../domain/progress';
import { dailyReport } from '../domain/report';
import { DiaryApi, GoalsApi, WeightApi } from './contracts';

export type Range = 7 | 30 | 90 | 'all';
export interface AnalyticsQuery {
  range: Range;
  weeks: 1 | 4;
}
export interface WeightRow extends Weight {
  change: number | null;
}
export interface AnalyticsView {
  current?: Weight;
  history: WeightRow[];
  goal: Goal | null;
  change: number | null;
  trend: Trend | null;
  reportFrom: DayKey;
  progress: number | null;
  estimate: DayKey | null;
  stats: ReturnType<typeof weeklyStats>;
}
export abstract class AnalyticsApi {
  abstract getSummary(query: AnalyticsQuery): Observable<AnalyticsView>;
  abstract exportReport(from: DayKey, to: DayKey): Observable<string>;
}
@Injectable()
export class LocalAnalyticsApi extends AnalyticsApi {
  private readonly weights = inject(WeightApi);
  private readonly diary = inject(DiaryApi);
  private readonly goals = inject(GoalsApi);
  getSummary({ range, weeks }: AnalyticsQuery) {
    const end = today();
    const start = range === 'all' ? '' : offsetDate(end, 1 - range);
    const statsStart = offsetDate(end, 1 - 7 * weeks);
    return forkJoin({
      weights: this.weights.getWeights(),
      goals: this.goals.getGoals(),
      days: this.diary.getDays(range === 'all' ? '0001-01-01' : statsStart, end),
    }).pipe(
      map(({ weights, goals, days }): AnalyticsView => {
        const chronological = byDate(weights).filter((w) => w.date <= end);
        const current = chronological.at(-1);
        const history = chronological
          .map((w, index) => ({ ...w, change: index ? w.kg - chronological[index - 1].kg : null }))
          .filter((w) => w.date >= start);
        const trend = weightTrend(history);
        const goal = goalOn(goals, end);
        const change = history.length >= 2 ? history[history.length - 1].kg - history[0].kg : null;
        const reportFrom =
          start ||
          days.reduce((first, day) => (day.date < first ? day.date : first), chronological[0]?.date ?? end);
        return {
          current,
          history,
          change,
          goal,
          trend,
          reportFrom,
          stats: weeklyStats(days.filter((day) => day.date >= statsStart)),
          progress: goalProgress(goal, current),
          estimate: estimatedDate(goal, current, trend, end),
        };
      }),
    );
  }
  exportReport(from: DayKey, to: DayKey) {
    if (!isDate(from) || !isDate(to) || from > to)
      return throwError(() => new Error('Choose a valid date range.'));
    return forkJoin({
      days: this.diary.getDays(from, to),
      weights: this.weights.getWeights(),
      goals: this.goals.getGoals(),
    }).pipe(
      map(({ days, weights, goals }) =>
        dailyReport(
          days,
          weights.filter((w) => w.date >= from && w.date <= to),
          goals,
        ),
      ),
    );
  }
}
