import { describe, expect, it } from 'vitest';
import { blankDay, balance, copyMeals, requireOpen } from './diary';
import { dailyIntake, entryTotal, perServing, scaled, snapshot } from './nutrition';
import { IngredientDetail, Product } from '../models';

const oats: Product = {
  id: 'oats',
  name: 'Oats',
  category: 'Grains',
  brand: '',
  visibility: 'Public',
  status: 'Active',
  ownerId: 'owner',
  nutrition: { kcal: 370, protein: 12, carbs: 60, fat: 7 },
};
const yogurt: Product = {
  ...oats,
  id: 'yogurt',
  name: 'Yogurt',
  nutrition: { kcal: 73, protein: 10, carbs: 3.8, fat: 2 },
};
const parts: IngredientDetail[] = [
  { productId: oats.id, grams: 75.5, product: oats },
  { productId: yogurt.id, grams: 160, product: yogurt },
];
const sampleMeal = () => ({
  id: 'breakfast',
  name: 'Breakfast',
  entries: [
    snapshot('product', oats, 50),
    snapshot('recipe', { id: 'bowl', name: 'Bowl', nutrition: perServing(parts, 2) }, 1.5),
  ],
});

describe('nutrition quantities and diary records', () => {
  it('scales label calories and macros independently for fractional grams', () => {
    const total = entryTotal(snapshot('product', oats, 25.25));
    expect(total.kcal).toBeCloseTo(93.425, 8);
    expect(total.protein).toBeCloseTo(3.03, 8);
    expect(total.carbs).toBeCloseTo(15.15, 8);
    expect(total.fat).toBeCloseTo(1.7675, 8);
  });
  it('divides all ingredients by the yield once, without intermediate rounding', () => {
    const serving = perServing(parts, 2);
    expect(serving.kcal).toBeCloseTo((279.35 + 116.8) / 2, 8);
    expect(serving.protein).toBeCloseTo((9.06 + 16) / 2, 8);
    expect(serving.carbs).toBeCloseTo((45.3 + 6.08) / 2, 8);
    expect(serving.fat).toBeCloseTo((5.285 + 3.2) / 2, 8);
  });
  it('adds product grams and fractional recipe servings across meals', () => {
    const meal = sampleMeal();
    const total = dailyIntake([meal, { ...meal, id: 'later' }]);
    expect(total.kcal).toBeCloseTo(2 * (185 + 198.075 * 1.5), 8);
    expect(total.protein).toBeCloseTo(2 * (6 + 12.53 * 1.5), 8);
  });
  it('keeps a frozen unit basis for later quantity changes', () => {
    const source = structuredClone(oats);
    const logged = snapshot('product', source, 50);
    source.nutrition.kcal = 900;
    source.name = 'Revised oats';
    logged.quantity = 75;
    expect(logged.name).toBe('Oats');
    expect(entryTotal(logged).kcal).toBe(277.5);
  });
  it('subtracts active and resting energy from intake', () => {
    const day = blankDay('2026-03-05');
    day.meals = [sampleMeal()];
    day.energy = { active: 300, resting: 1550, source: 'manual', updatedAt: '2026-03-05T16:00:00Z' };
    expect(balance(day)).toBeCloseTo(dailyIntake(day.meals).kcal - 1850);
  });
  it('distinguishes a missing balance from an explicitly recorded zero', () => {
    const day = blankDay('2026-03-05');
    expect(balance(day)).toBeNull();
    day.energy = { active: 0, resting: 0, source: 'manual', updatedAt: '2026-03-05T16:00:00Z' };
    expect(balance(day)).toBeNull();
    day.status = 'Closed';
    expect(balance(day)).toBe(0);
  });
  it('copies independent meals and unit snapshots without copying date, status, energy or identifiers', () => {
    const source = blankDay('2026-03-05');
    source.meals = [sampleMeal()];
    source.status = 'Closed';
    const target = blankDay('2026-03-06');
    target.energy = { active: 20, resting: 10, source: 'manual', updatedAt: '2026-03-06T16:00:00Z' };
    copyMeals(source, target);
    expect(target.date).toBe('2026-03-06');
    expect(target.status).toBe('Open');
    expect(target.energy.active).toBe(20);
    expect(target.meals[0].id).not.toBe(source.meals[0].id);
    expect(target.meals[0].entries[0].id).not.toBe(source.meals[0].entries[0].id);
    expect(dailyIntake(target.meals)).toEqual(dailyIntake(source.meals));
    target.meals[0].entries[0].unitNutrition.kcal = 0;
    expect(source.meals[0].entries[0].unitNutrition.kcal).toBe(370);
  });
  it('rejects a missing source, repeat copies and writes to a closed target', () => {
    const day = blankDay('2026-03-05');
    expect(() => copyMeals(undefined, day)).toThrow(/no meals/i);
    day.meals = [sampleMeal()];
    expect(() => copyMeals(day, day)).toThrow(/empty/i);
    day.status = 'Closed';
    expect(() => requireOpen(day)).toThrow(/reopen/i);
    expect(() => copyMeals(undefined, day)).toThrow(/reopen/i);
  });
  it('returns zero nutrients for an empty day', () => {
    expect(dailyIntake([])).toEqual(scaled(oats.nutrition, 0));
  });
});
