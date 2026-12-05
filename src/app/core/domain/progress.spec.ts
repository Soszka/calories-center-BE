import { describe, expect, it } from 'vitest';
import { ageOn, isDate, offsetDate } from '../dates';
import { Goal, Profile, Weight } from '../models';
import {
  calorieEstimate,
  estimatedDate,
  goalOn,
  goalProgress,
  trendValue,
  weeklyStats,
  weightTrend,
} from './progress';
import { blankDay } from './diary';
import { dailyReport } from './report';

const goal: Goal = {
  id: 'goal',
  effectiveFrom: '2026-11-01',
  kcal: 2600,
  protein: 160,
  carbs: 235,
  fat: 80,
  startKg: 101,
  targetKg: 85,
  targetDate: '2027-05-07',
};
const profile: Profile = {
  id: 'demo',
  name: 'Demo',
  birthDate: '1998-12-12',
  heightCm: 179,
  sex: 'Male',
  activity: 'Moderate',
  email: 'demo@example.com',
  role: 'USER',
};
const weights: Weight[] = [
  { id: 'a', date: '2026-11-01', kg: 100 },
  { id: 'b', date: '2026-11-04', kg: 99.7 },
  { id: 'c', date: '2026-11-15', kg: 98.6 },
];

describe('dates and historical goals', () => {
  it('handles leap days, DST boundaries and the birthday anniversary', () => {
    expect(isDate('2026-02-29')).toBe(false);
    expect(isDate('2024-02-29')).toBe(true);
    expect(offsetDate('2026-03-29', 1)).toBe('2026-03-30');
    expect(ageOn(profile.birthDate, '2026-12-11')).toBe(27);
    expect(ageOn(profile.birthDate, '2026-12-12')).toBe(28);
  });
  it('selects by effective date and uses the latest revision on the same day', () => {
    const changes = [
      goal,
      { ...goal, id: 'g2', effectiveFrom: '2026-12-01', kcal: 2300 },
      { ...goal, id: 'g3', effectiveFrom: '2026-12-01', kcal: 2250 },
    ];
    expect(goalOn(changes, '2026-10-31')).toBeNull();
    expect(goalOn(changes, '2026-11-30')?.kcal).toBe(2600);
    expect(goalOn(changes, '2026-12-01')?.kcal).toBe(2250);
  });
});
describe('weight analytics', () => {
  it('fits a regression over elapsed days even when the input is out of order', () => {
    const trend = weightTrend([weights[2], weights[0], weights[1]])!;
    expect(trend.dailySlope * 7).toBeCloseTo(-0.7, 8);
    expect(trendValue(trend, '2026-11-08')).toBeCloseTo(99.3, 8);
  });
  it('requires three observations and actual elapsed time', () => {
    expect(weightTrend(weights.slice(0, 2))).toBeNull();
    expect(weightTrend([weights[0], weights[0], weights[0]])).toBeNull();
  });
  it('uses the goal baseline in both loss and gain directions', () => {
    expect(goalProgress(goal, { ...weights[0], kg: 93 })).toBe(50);
    expect(goalProgress({ ...goal, startKg: 80, targetKg: 90 }, { ...weights[0], kg: 85 })).toBe(50);
    expect(goalProgress(goal, { ...weights[0], kg: 80 })).toBe(100);
    expect(goalProgress({ ...goal, startKg: null }, weights[0])).toBeNull();
  });
  it('forecasts from measurements independently of the requested target date', () => {
    const trend = weightTrend(weights)!;
    const date = estimatedDate({ ...goal, targetKg: 97.6 }, weights[2], trend, '2026-11-15');
    expect(date).toBe('2026-11-25');
    expect(estimatedDate(goal, weights[2], { ...trend, dailySlope: 0.2 }, '2026-11-15')).toBeNull();
    expect(estimatedDate(goal, weights[2], null, '2026-11-15')).toBeNull();
  });
  it('calculates Mifflin–St Jeor using age, sex, height and latest weight', () => {
    const result = calorieEstimate(profile, weights[2], '2026-12-01')!;
    expect(result.bmr).toBe(10 * 98.6 + 6.25 * 179 - 5 * 27 + 5);
    expect(result.tdee).toBe(result.bmr * 1.55);
    expect(calorieEstimate({ ...profile, sex: 'Female' }, weights[2], '2026-12-01')?.bmr).toBe(
      result.bmr - 166,
    );
    expect(calorieEstimate(profile, undefined, '2026-12-01')).toBeNull();
  });
  it('averages only closed days with energy records, including intentional zeros', () => {
    const complete = blankDay('2026-11-01');
    complete.status = 'Closed';
    complete.energy = { active: 0, resting: 1600, source: 'manual', updatedAt: '2026-11-01T18:00:00Z' };
    expect(weeklyStats([complete, { ...complete, status: 'Open' }, { ...complete, energy: null }])).toEqual({
      intake: 0,
      balance: -1600,
      count: 1,
    });
    expect(weeklyStats([])).toBeNull();
  });
  it('writes weight-only days to CSV with empty intake and expenditure cells', () => {
    const csv = dailyReport([], weights.slice(0, 1), [goal]);
    expect(csv.split('\r\n')[1]).toBe('2026-11-01,,,,,2600,,,,100');
  });
});
