import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { offsetDate, today } from '../dates';
import { initialQuery } from '../domain/catalog';
import { dailyIntake } from '../domain/nutrition';
import { calorieEstimate, goalOn } from '../domain/progress';
import { Product, RecipeInput } from '../models';
import { demoData } from '../storage/demo-data';
import { storageKey } from '../storage/versioned-storage';
import { AnalyticsApi } from './analytics.api';
import { DashboardApi } from './dashboard.api';
import { DiaryApi, GoalsApi, ProductsApi, ProfileApi, RecipesApi, WeightApi } from './contracts';
import { dataProviders } from './providers';

const get = firstValueFrom;
const now = today(),
  next = offsetDate(now, 1);
const recipe: RecipeInput = {
  name: 'Test porridge',
  category: 'Breakfast',
  visibility: 'Public',
  servings: 2,
  ingredients: [{ productId: 'p01', grams: 100 }],
};

describe('local API and cross-feature projections', () => {
  let diary: DiaryApi,
    products: ProductsApi,
    recipes: RecipesApi,
    dashboard: DashboardApi,
    analytics: AnalyticsApi,
    weights: WeightApi;
  beforeEach(() => {
    localStorage.setItem(storageKey, JSON.stringify(demoData(now)));
    TestBed.configureTestingModule({ providers: dataProviders });
    diary = TestBed.inject(DiaryApi);
    products = TestBed.inject(ProductsApi);
    recipes = TestBed.inject(RecipesApi);
    dashboard = TestBed.inject(DashboardApi);
    analytics = TestBed.inject(AnalyticsApi);
    weights = TestBed.inject(WeightApi);
  });

  it('creates, filters, sorts, pages, archives and restores products', async () => {
    const [food] = await get(products.getByIds(['p01']));
    await get(products.createProduct({ ...food, name: 'Test grain', visibility: 'Private' }));
    const query = {
      ...initialQuery,
      category: 'Grains',
      visibility: 'Private' as const,
      minProtein: 12,
      search: 'test',
    };
    const page = await get(products.getProducts(query));
    expect(page.total).toBe(1);
    const id = page.items[0].id;
    expect(id).not.toBe(food.id);
    await get(products.setStatus(id, 'Archived'));
    expect((await get(products.getProducts(query))).total).toBe(0);
    expect((await get(products.getProducts({ ...query, status: 'Archived' }))).total).toBe(1);
    await get(products.setStatus(id, 'Active'));
    expect((await get(products.getProducts(query))).items[0].id).toBe(id);
    const first = await get(
      products.getProducts({ ...initialQuery, size: 2, sort: 'kcal', direction: 'desc' }),
    );
    const second = await get(
      products.getProducts({ ...initialQuery, page: 1, size: 2, sort: 'kcal', direction: 'desc' }),
    );
    expect(first.items[1].nutrition.kcal).toBeGreaterThanOrEqual(second.items[0].nutrition.kcal);
    expect(second.items.map((i) => i.id)).not.toContain(first.items[0].id);
  });
  it('enforces ingredient visibility, positive whole yields and uniqueness at the API boundary', async () => {
    await expect(
      get(recipes.saveRecipe(null, { ...recipe, ingredients: [{ productId: 'p28', grams: 10 }] })),
    ).rejects.toThrow(/public/i);
    await expect(get(recipes.saveRecipe(null, { ...recipe, servings: 1.5 }))).rejects.toThrow(/whole/i);
    await expect(
      get(
        recipes.saveRecipe(null, { ...recipe, ingredients: [...recipe.ingredients, ...recipe.ingredients] }),
      ),
    ).rejects.toThrow(/once/i);
    await expect(
      get(recipes.saveRecipe(null, { ...recipe, ingredients: [{ productId: 'p01', grams: 0 }] })),
    ).rejects.toThrow(/greater/i);
    const [oats] = await get(products.getByIds(['p01']));
    await expect(get(products.updateProduct(oats.id, { ...oats, visibility: 'Private' }))).rejects.toThrow(
      /public recipe/i,
    );
  });
  it('keeps archived ingredients in existing recipes and excludes them from new recipes and entries', async () => {
    await get(products.setStatus('p01', 'Archived'));
    expect((await get(recipes.getById('r01'))).parts.find((p) => p.productId === 'p01')?.product.status).toBe(
      'Archived',
    );
    await expect(get(recipes.saveRecipe(null, recipe))).rejects.toThrow(/archived/i);
    await expect(
      get(
        diary.saveMeal(next, null, {
          name: 'Breakfast',
          entries: [{ kind: 'product', sourceId: 'p01', quantity: 1 }],
        }),
      ),
    ).rejects.toThrow(/active/i);
  });
  it('uses snapshots for both source kinds through catalog edits and on subsequent quantity edits', async () => {
    await get(recipes.saveRecipe(null, recipe));
    const source = (await get(recipes.getRecipes({ ...initialQuery, search: recipe.name }))).items[0];
    const [oats] = await get(products.getByIds(['p01']));
    await get(
      diary.saveMeal(next, null, {
        name: 'Breakfast',
        entries: [
          { kind: 'product', sourceId: oats.id, quantity: 50 },
          { kind: 'recipe', sourceId: source.id, quantity: 0.5 },
        ],
      }),
    );
    await get(diary.updateEnergy(next, 400, 1500));
    const before = await get(dashboard.getSummary(next));
    expect(before.intake?.kcal).toBeCloseTo(379 * 0.75);
    expect(before.balance).toBeCloseTo(379 * 0.75 - 1900);
    await get(products.updateProduct(oats.id, { ...oats, nutrition: { ...oats.nutrition, kcal: 500 } }));
    expect((await get(recipes.getById(source.id))).nutrition.kcal).toBe(250);
    await get(recipes.saveRecipe(source.id, { ...recipe, servings: 1 }));
    await get(recipes.setStatus(source.id, 'Archived'));
    expect((await get(dashboard.getSummary(next))).intake).toEqual(before.intake);
    const meal = (await get(diary.getDay(next))).meals[0];
    await get(
      diary.saveMeal(next, meal.id, {
        name: 'Breakfast',
        entries: meal.entries.map((entry) => ({ ...entry, quantity: entry.quantity * 2 })),
      }),
    );
    expect((await get(dashboard.getSummary(next))).intake?.kcal).toBeCloseTo(379 * 1.5);
  });
  it('re-keys copied entries once, rejects a second copy, and leaves target energy intact', async () => {
    await get(diary.updateEnergy(next, 0, 120));
    await get(diary.copyPreviousDay(next));
    const [source, target] = await Promise.all([get(diary.getDay(now)), get(diary.getDay(next))]);
    expect(target.energy?.resting).toBe(120);
    expect(target.status).toBe('Open');
    expect(target.meals[0].entries[0].id).not.toBe(source.meals[0].entries[0].id);
    expect(dailyIntake(target.meals)).toEqual(dailyIntake(source.meals));
    await expect(get(diary.copyPreviousDay(next))).rejects.toThrow(/empty/i);
    expect((await get(diary.getDay(next))).meals.length).toBe(source.meals.length);
  });
  it('blocks every intake mutation on a closed day and permits late energy correction and reopening', async () => {
    const meal = (await get(diary.getDay(now))).meals[0];
    await get(diary.setClosed(now, true));
    const input = { name: meal.name, entries: meal.entries };
    for (const action of [
      diary.saveMeal(now, null, input),
      diary.saveMeal(now, meal.id, input),
      diary.removeMeal(now, meal.id),
      diary.copyPreviousDay(now),
    ]) {
      await expect(get(action)).rejects.toThrow(/reopen/i);
    }
    await get(diary.updateEnergy(now, 24, 1500));
    await get(diary.updateEnergy(now, 42, 1500));
    expect((await get(dashboard.getSummary(now))).burned).toBe(1542);
    await get(diary.setClosed(now, false));
    await get(diary.removeMeal(now, meal.id));
    expect((await get(diary.getDay(now))).meals.some((m) => m.id === meal.id)).toBe(false);
  });
  it('keeps failed edits atomic across meal entries and leaves missing dates unmaterialized', async () => {
    await expect(
      get(
        diary.saveMeal(next, null, {
          name: 'Test',
          entries: [
            { kind: 'product', sourceId: 'p01', quantity: 90 },
            { kind: 'product', sourceId: 'missing', quantity: 10 },
          ],
        }),
      ),
    ).rejects.toThrow();
    expect(await get(diary.getDays(next, next))).toEqual([]);
    const summary = await get(dashboard.getSummary(next));
    expect(summary.balance).toBeNull();
    expect(summary.week.at(-1)?.value).toBeNull();
  });
  it('applies goal revisions from today while retaining historical daily targets and the original weight baseline', async () => {
    const goals = TestBed.inject(GoalsApi),
      previous = goalOn(await get(goals.getGoals()), now)!;
    await get(goals.updateGoals({ ...previous, kcal: 2111 }));
    expect((await get(dashboard.getSummary(now))).goal?.kcal).toBe(2111);
    expect((await get(dashboard.getSummary(offsetDate(now, -1)))).goal?.kcal).toBe(previous.kcal);
    expect(goalOn(await get(goals.getGoals()), now)?.startKg).toBe(previous.startKg);
    await get(goals.updateGoals({ ...previous, targetKg: 84 }));
    expect(goalOn(await get(goals.getGoals()), now)?.startKg).toBe(96.5);
  });
  it('requires explicit duplicate-weight replacement and updates analytics, calculator and CSV', async () => {
    const existing = (await get(weights.getWeights())).find((w) => w.date === now)!;
    await expect(get(weights.saveWeight(null, { date: now, kg: 95 }))).rejects.toThrow(/replacement/i);
    await get(weights.saveWeight(null, { date: now, kg: 95 }, existing.id));
    const view = await get(analytics.getSummary({ range: 30, weeks: 4 }));
    expect(view.current?.id).toBe(existing.id);
    expect(view.current?.kg).toBe(95);
    expect(view.history.filter((w) => w.date === now)).toHaveLength(1);
    const profile = await get(TestBed.inject(ProfileApi).getProfile());
    expect(calorieEstimate(profile, view.current, now)!.bmr).toBeLessThan(
      calorieEstimate(profile, existing, now)!.bmr,
    );
    const csv = await get(analytics.exportReport(now, now));
    const cols = csv.trim().split('\r\n')[1].split(',');
    expect(cols[0]).toBe(now);
    expect(Number(cols[1])).toBeCloseTo((await get(dashboard.getSummary(now))).intake!.kcal, 2);
    expect(cols.at(-1)).toBe('95');
    await get(weights.deleteWeight(existing.id));
    expect((await get(analytics.getSummary({ range: 7, weeks: 1 }))).current?.date).not.toBe(now);
  });
  it('includes older diary-only dates in an all-time export without extending the weekly averages', async () => {
    const old = offsetDate(now, -120);
    const before = await get(analytics.getSummary({ range: 30, weeks: 1 }));
    await get(diary.updateEnergy(old, 125, 1650));
    await get(diary.setClosed(old, true));
    const all = await get(analytics.getSummary({ range: 'all', weeks: 1 }));
    expect(all.reportFrom).toBe(old);
    expect(all.stats).toEqual(before.stats);
    expect(before.reportFrom).toBe(offsetDate(now, -29));
    expect(await get(analytics.exportReport(all.reportFrom, now))).toContain(old + ',0,125,1650,-1775,');
  });
  it('preserves independent writes started together', async () => {
    await Promise.all([
      get(diary.updateEnergy(next, 10, 20)),
      get(
        diary.saveMeal(next, null, {
          name: 'Snack',
          entries: [{ kind: 'product', sourceId: 'p02', quantity: 100 }],
        }),
      ),
    ]);
    const day = await get(diary.getDay(next));
    expect(day.meals.length).toBe(1);
    expect(day.energy?.active).toBe(10);
  });
});

it('can route products through a different provider while recipes and diary remain local', async () => {
  const db = demoData(now);
  localStorage.setItem(storageKey, JSON.stringify(db));
  const remote: Product = {
    ...db.products[0],
    id: 'remote-104',
    name: 'Remote product',
    nutrition: { kcal: 200, protein: 10, carbs: 20, fat: 8 },
  };
  const getByIds = vi.fn((ids: string[]) => of([remote].filter((p) => ids.includes(p.id))));
  TestBed.configureTestingModule({
    providers: [...dataProviders, { provide: ProductsApi, useValue: { getByIds } }],
  });
  const recipes = TestBed.inject(RecipesApi),
    diary = TestBed.inject(DiaryApi);
  await get(recipes.saveRecipe(null, { ...recipe, ingredients: [{ productId: remote.id, grams: 80 }] }));
  await get(
    diary.saveMeal(next, null, {
      name: 'Remote snack',
      entries: [{ kind: 'product', sourceId: remote.id, quantity: 40 }],
    }),
  );
  const stored = (await get(diary.getDay(next))).meals[0];
  expect(dailyIntake([stored]).kcal).toBe(80);
  expect(getByIds).toHaveBeenCalledWith([remote.id]);
});
