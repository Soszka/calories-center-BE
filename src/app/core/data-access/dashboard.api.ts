import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { DayKey, EnergyRecord, Goal, Nutrition } from '../models';
import { offsetDate } from '../dates';
import { balance, blankDay, burned, hasIntake } from '../domain/diary';
import { dailyIntake } from '../domain/nutrition';
import { goalOn } from '../domain/progress';
import { DiaryApi, GoalsApi } from './contracts';

export interface BalancePoint {
  date: DayKey;
  value: number | null;
}
export interface DashboardSummary {
  intake: Nutrition | null;
  burned: number | null;
  balance: number | null;
  goal: Goal | null;
  energy: EnergyRecord | null;
  week: BalancePoint[];
}
export abstract class DashboardApi {
  abstract getSummary(date: DayKey): Observable<DashboardSummary>;
}
@Injectable()
export class LocalDashboardApi extends DashboardApi {
  private readonly diary = inject(DiaryApi);
  private readonly goals = inject(GoalsApi);
  getSummary(date: DayKey) {
    return forkJoin({
      days: this.diary.getDays(offsetDate(date, -6), date),
      goals: this.goals.getGoals(),
    }).pipe(
      map(({ days, goals }) => {
        const records = new Map(days.map((d) => [d.date, d]));
        const day = records.get(date) ?? blankDay(date);
        const week = Array.from({ length: 7 }, (_, i) => {
          const key = offsetDate(date, i - 6);
          const record = records.get(key);
          return { date: key, value: record ? balance(record) : null };
        });
        return {
          intake: hasIntake(day) ? dailyIntake(day.meals) : null,
          burned: burned(day.energy),
          balance: balance(day),
          goal: goalOn(goals, date),
          energy: day.energy,
          week,
        };
      }),
    );
  }
}
