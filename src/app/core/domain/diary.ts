import { DayKey, DiaryDay, EnergyRecord, Meal } from '../models';
import { dailyIntake } from './nutrition';

export const blankDay = (date: DayKey): DiaryDay => ({ date, status: 'Open', meals: [], energy: null });
export function requireOpen(day: DiaryDay): void {
  if (day.status === 'Closed') throw new Error('Reopen this day before changing meals.');
}
export function copyMeals(previous: DiaryDay | undefined, target: DiaryDay): void {
  requireOpen(target);
  if (target.meals.length) throw new Error('The receiving day must be empty before you can copy meals.');
  if (!previous?.meals.length) throw new Error('There are no meals to copy from the previous day.');
  target.meals = previous.meals.map((meal) => ({
    ...meal,
    id: crypto.randomUUID(),
    entries: meal.entries.map((entry) => ({ ...structuredClone(entry), id: crypto.randomUUID() })),
  }));
}
export function hasIntake(day: DiaryDay): boolean {
  return day.status === 'Closed' || day.meals.some((meal) => meal.entries.length > 0);
}
export function burned(energy: EnergyRecord | null): number | null {
  return energy ? energy.active + energy.resting : null;
}
export function balance(day: DiaryDay): number | null {
  const expenditure = burned(day.energy);
  return expenditure !== null && hasIntake(day) ? dailyIntake(day.meals).kcal - expenditure : null;
}
export function validateMeal(meal: Meal): void {
  if (!meal.name.trim()) throw new Error('Enter a meal name.');
  if (!meal.entries.length) throw new Error('Add at least one product or recipe.');
  for (const entry of meal.entries) {
    if (!Number.isFinite(entry.quantity) || entry.quantity <= 0)
      throw new Error('Each amount must be greater than zero.');
  }
}
