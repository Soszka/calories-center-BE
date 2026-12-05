import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Database, DayKey, DiaryDay, DiaryEntry, Meal } from '../models';
import { isDate, offsetDate } from '../dates';
import { blankDay, copyMeals, requireOpen, validateMeal } from '../domain/diary';
import { snapshot } from '../domain/nutrition';
import { LocalStore } from '../storage/local-store';
import { DiaryApi, EntryInput, MealInput, ProductsApi, RecipesApi } from './contracts';

function editableRecord(db: Database, date: DayKey): DiaryDay {
  if (!isDate(date)) throw new Error('Choose a valid date.');
  const existing = db.days.find((day) => day.date === date);
  if (existing) return existing;
  const day = blankDay(date);
  db.days.push(day);
  return day;
}

@Injectable()
export class LocalDiaryApi extends DiaryApi {
  private readonly store = inject(LocalStore);
  private readonly products = inject(ProductsApi);
  private readonly recipes = inject(RecipesApi);

  getDay(date: DayKey) {
    return this.store.read((db) => db.days.find((day) => day.date === date) ?? blankDay(date));
  }
  getDays(from: DayKey, to: DayKey) {
    return this.store.read((db) => db.days.filter((day) => day.date >= from && day.date <= to));
  }

  saveMeal(date: DayKey, id: string | null, input: MealInput) {
    return this.store.write(async (db) => {
      const day = editableRecord(db, date);
      requireOpen(day);
      const original = day.meals.find((meal) => meal.id === id);
      if (id && !original) throw new Error('This meal no longer exists.');
      const entries = await Promise.all(input.entries.map((entry) => this.resolveEntry(entry, original)));
      const meal = { id: id ?? crypto.randomUUID(), name: input.name.trim(), entries };
      validateMeal(meal);
      if (new Set(entries.map((entry) => entry.id)).size !== entries.length)
        throw new Error('A meal entry was repeated.');
      if (original) Object.assign(original, meal);
      else day.meals.push(meal);
    });
  }
  removeMeal(date: DayKey, id: string) {
    return this.store.write((db) => {
      const day = editableRecord(db, date);
      requireOpen(day);
      if (!day.meals.some((meal) => meal.id === id)) throw new Error('This meal no longer exists.');
      day.meals = day.meals.filter((meal) => meal.id !== id);
    });
  }
  copyPreviousDay(date: DayKey) {
    return this.store.write((db) =>
      copyMeals(
        db.days.find((day) => day.date === offsetDate(date, -1)),
        editableRecord(db, date),
      ),
    );
  }
  setClosed(date: DayKey, closed: boolean) {
    return this.store.write((db) => {
      editableRecord(db, date).status = closed ? 'Closed' : 'Open';
    });
  }
  updateEnergy(date: DayKey, active: number, resting: number) {
    return this.store.write((db) => {
      if (![active, resting].every((value) => Number.isFinite(value) && value >= 0))
        throw new Error('Enter non-negative values for both energy fields.');
      editableRecord(db, date).energy = {
        active,
        resting,
        updatedAt: new Date().toISOString(),
        source: 'manual',
      };
    });
  }
  private async resolveEntry(input: EntryInput, original?: Meal): Promise<DiaryEntry> {
    if (input.id) {
      const previous = original?.entries.find((entry) => entry.id === input.id);
      if (!previous || previous.sourceId !== input.sourceId || previous.kind !== input.kind)
        throw new Error('This meal entry has changed. Open the meal again.');
      return { ...previous, quantity: input.quantity };
    }
    const source =
      input.kind === 'product'
        ? (await firstValueFrom(this.products.getByIds([input.sourceId])))[0]
        : await firstValueFrom(this.recipes.getById(input.sourceId));
    if (!source || source.status !== 'Active') throw new Error('Choose an active item from the food base.');
    return snapshot(input.kind, source, input.quantity);
  }
}
