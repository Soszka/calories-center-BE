import { DiaryEntry, EntryKind, IngredientDetail, Meal, Nutrition } from '../models';

export const nutrientKeys = ['kcal', 'protein', 'carbs', 'fat'] as const;
export const emptyNutrition = (): Nutrition => ({ kcal: 0, protein: 0, carbs: 0, fat: 0 });

export function scaled(value: Nutrition, factor: number): Nutrition {
  return {
    kcal: value.kcal * factor,
    protein: value.protein * factor,
    carbs: value.carbs * factor,
    fat: value.fat * factor,
  };
}
export function totalNutrition(values: Nutrition[]): Nutrition {
  return values.reduce((total, item) => {
    for (const key of nutrientKeys) total[key] += item[key];
    return total;
  }, emptyNutrition());
}
export function perServing(parts: IngredientDetail[], servings: number): Nutrition {
  if (servings <= 0) return emptyNutrition();
  return scaled(
    totalNutrition(parts.map((part) => scaled(part.product.nutrition, part.grams / 100))),
    1 / servings,
  );
}
export function snapshot(
  kind: EntryKind,
  source: { id: string; name: string; nutrition: Nutrition },
  quantity: number,
): DiaryEntry {
  return {
    id: crypto.randomUUID(),
    kind,
    sourceId: source.id,
    name: source.name,
    quantity,
    unitNutrition: { ...source.nutrition },
  };
}
export const entryTotal = (entry: DiaryEntry) =>
  scaled(entry.unitNutrition, entry.kind === 'product' ? entry.quantity / 100 : entry.quantity);
export const mealTotal = (meal: Meal) => totalNutrition(meal.entries.map(entryTotal));
export const dailyIntake = (meals: Meal[]) => totalNutrition(meals.map(mealTotal));
