import { DiaryDay, Goal, Weight } from '../models';
import { balance, hasIntake } from './diary';
import { dailyIntake } from './nutrition';
import { goalOn } from './progress';

export function dailyReport(days: DiaryDay[], weights: Weight[], goals: Goal[]): string {
  const records = new Map(days.map((day) => [day.date, day]));
  const measurements = new Map(weights.map((w) => [w.date, w.kg]));
  const dates = [...new Set([...records.keys(), ...measurements.keys()])].sort();
  const header =
    'Date,Intake (kcal),Active (kcal),Resting (kcal),Balance (kcal),Calorie goal (kcal),Protein (g),Carbs (g),Fat (g),Weight (kg)';
  const rows = dates.map((date) => {
    const day = records.get(date);
    const intake = day && hasIntake(day) ? dailyIntake(day.meals) : null;
    return [
      date,
      intake?.kcal,
      day?.energy?.active,
      day?.energy?.resting,
      day ? balance(day) : null,
      goalOn(goals, date)?.kcal,
      intake?.protein,
      intake?.carbs,
      intake?.fat,
      measurements.get(date),
    ]
      .map((value) => (typeof value === 'number' ? Number(value.toFixed(2)) : (value ?? '')))
      .join(',');
  });
  return [header, ...rows].join('\r\n') + '\r\n';
}
