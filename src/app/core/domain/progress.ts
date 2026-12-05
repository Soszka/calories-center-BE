import { DayKey, DiaryDay, Goal, Profile, Weight, activityFactors } from '../models';
import { ageOn, dayNumber, offsetDate } from '../dates';
import { balance } from './diary';
import { dailyIntake } from './nutrition';

export function goalOn(goals: Goal[], date: DayKey): Goal | null {
  return goals.reduce<Goal | null>(
    (current, goal) =>
      goal.effectiveFrom <= date && (!current || goal.effectiveFrom >= current.effectiveFrom)
        ? goal
        : current,
    null,
  );
}
export const byDate = <T extends { date: DayKey }>(rows: T[]) =>
  [...rows].sort((a, b) => a.date.localeCompare(b.date));
export interface Trend {
  origin: DayKey;
  intercept: number;
  dailySlope: number;
}
export function weightTrend(measurements: Weight[]): Trend | null {
  if (measurements.length < 3) return null;
  const origin = byDate(measurements)[0].date;
  const pairs = measurements.map((w) => ({ x: dayNumber(w.date) - dayNumber(origin), y: w.kg }));
  const meanX = pairs.reduce((sum, p) => sum + p.x, 0) / pairs.length;
  const meanY = pairs.reduce((sum, p) => sum + p.y, 0) / pairs.length;
  const variance = pairs.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0);
  if (!variance) return null;
  const dailySlope = pairs.reduce((sum, p) => sum + (p.x - meanX) * (p.y - meanY), 0) / variance;
  return { origin, intercept: meanY - dailySlope * meanX, dailySlope };
}
export const trendValue = (trend: Trend, date: DayKey) =>
  trend.intercept + trend.dailySlope * (dayNumber(date) - dayNumber(trend.origin));
export function goalProgress(goal: Goal | null, current: Weight | undefined): number | null {
  if (!goal || !current || goal.startKg === null) return null;
  const distance = goal.targetKg - goal.startKg;
  if (distance === 0) return current.kg === goal.targetKg ? 100 : 0;
  return Math.min(100, Math.max(0, (100 * (current.kg - goal.startKg)) / distance));
}
export function estimatedDate(
  goal: Goal | null,
  current: Weight | undefined,
  trend: Trend | null,
  asOf: DayKey,
): DayKey | null {
  if (!goal || !current || !trend || !trend.dailySlope) return null;
  const remaining = goal.targetKg - current.kg;
  if (goalProgress(goal, current) === 100) return current.date;
  const days = Math.ceil(remaining / trend.dailySlope);
  if (remaining / trend.dailySlope <= 0 || !Number.isFinite(days) || days > 365_000) return null;
  const result = offsetDate(current.date, days);
  return result >= asOf ? result : null;
}
export function calorieEstimate(profile: Profile, latest: Weight | undefined, asOf: DayKey) {
  if (!latest) return null;
  const bmr =
    10 * latest.kg +
    6.25 * profile.heightCm -
    5 * ageOn(profile.birthDate, asOf) +
    (profile.sex === 'Male' ? 5 : -161);
  return { bmr, tdee: bmr * activityFactors[profile.activity] };
}
export function weeklyStats(days: DiaryDay[]) {
  const complete = days.filter((day) => day.status === 'Closed' && day.energy !== null);
  if (!complete.length) return null;
  return {
    intake: complete.reduce((sum, day) => sum + dailyIntake(day.meals).kcal, 0) / complete.length,
    balance: complete.reduce((sum, day) => sum + (balance(day) ?? 0), 0) / complete.length,
    count: complete.length,
  };
}
