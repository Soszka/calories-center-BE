import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ActivityLevel, GoalInput, PersonalInfo, WeightInput, activityFactors } from '../models';
import { isDate, today } from '../dates';
import { byDate, goalOn } from '../domain/progress';
import { nutrientKeys } from '../domain/nutrition';
import { LocalStore } from '../storage/local-store';
import { GoalsApi, ProfileApi, WeightApi } from './contracts';

@Injectable()
export class LocalWeightApi extends WeightApi {
  private readonly store = inject(LocalStore);
  getWeights() {
    return this.store.read((db) => byDate(db.weights));
  }
  saveWeight(id: string | null, input: WeightInput, replaceId?: string) {
    return this.store.write((db) => {
      if (!isDate(input.date) || input.date > today() || !Number.isFinite(input.kg) || input.kg <= 0)
        throw new Error('Enter a positive weight and a date up to today.');
      const original = db.weights.find((w) => w.id === id);
      if (id && !original) throw new Error('This measurement no longer exists.');
      const collision = db.weights.find((w) => w.date === input.date && w.id !== id);
      if (collision && collision.id !== replaceId)
        throw new Error('A measurement already exists on this date. Confirm its replacement.');
      if (original) {
        if (collision) db.weights = db.weights.filter((w) => w.id !== collision.id);
        Object.assign(original, input);
      } else if (collision) Object.assign(collision, input);
      else db.weights.push({ ...input, id: crypto.randomUUID() });
    });
  }
  deleteWeight(id: string) {
    return this.store.write((db) => {
      if (!db.weights.some((w) => w.id === id)) throw new Error('This measurement no longer exists.');
      db.weights = db.weights.filter((w) => w.id !== id);
    });
  }
}
@Injectable()
export class LocalGoalsApi extends GoalsApi {
  private readonly store = inject(LocalStore);
  private readonly weights = inject(WeightApi);
  getGoals() {
    return this.store.read((db) => db.goals);
  }
  updateGoals(input: GoalInput) {
    return this.store.write(async (db) => {
      const date = today();
      if (!isDate(input.targetDate) || input.targetDate < date)
        throw new Error('Choose a target date today or later.');
      if (![...nutrientKeys.map((k) => input[k]), input.targetKg].every((v) => Number.isFinite(v) && v > 0))
        throw new Error('Each goal must be greater than zero.');
      const previous = goalOn(db.goals, date);
      const current = byDate(await firstValueFrom(this.weights.getWeights()))
        .filter((w) => w.date <= date)
        .at(-1);
      const startKg = previous?.targetKg === input.targetKg ? (previous.startKg ?? current?.kg) : current?.kg;
      db.goals.push({ ...input, id: crypto.randomUUID(), effectiveFrom: date, startKg: startKg ?? null });
    });
  }
}
@Injectable()
export class LocalProfileApi extends ProfileApi {
  private readonly store = inject(LocalStore);
  getProfile() {
    return this.store.read((db) => db.profile);
  }
  updateProfile(input: PersonalInfo) {
    return this.store.write((db) => {
      if (
        !input.name.trim() ||
        !isDate(input.birthDate) ||
        input.birthDate > today() ||
        !['Female', 'Male'].includes(input.sex) ||
        !Number.isFinite(input.heightCm) ||
        input.heightCm <= 0
      )
        throw new Error('Check your name, birth date, sex and height.');
      Object.assign(db.profile, input, { name: input.name.trim() });
    });
  }
  setActivity(level: ActivityLevel) {
    return this.store.write((db) => {
      if (!Object.hasOwn(activityFactors, level)) throw new Error('Choose a valid activity level.');
      db.profile.activity = level;
    });
  }
}
