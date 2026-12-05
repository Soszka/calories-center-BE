import {
  CatalogQuery,
  Page,
  Product,
  ProductInput,
  Recipe,
  RecipeView,
  recipeCategories,
  productCategories,
} from '../models';
import { nutrientKeys, perServing } from './nutrition';

export const initialQuery: CatalogQuery = {
  search: '',
  category: '',
  visibility: '',
  status: 'Active',
  minKcal: null,
  maxKcal: null,
  minProtein: null,
  sort: 'name',
  direction: 'asc',
  page: 0,
  size: 8,
};
export function pageOf<T>(rows: T[], page: number, size: number): Page<T> {
  const index = Math.max(0, Math.min(page, Math.ceil(rows.length / size) - 1));
  return { items: rows.slice(index * size, (index + 1) * size), total: rows.length, page: index, size };
}
export function catalogPage<T extends Product | RecipeView>(rows: T[], query: CatalogQuery): Page<T> {
  const search = query.search.trim().toLocaleLowerCase('en');
  const filtered = rows.filter(
    (row) =>
      row.name.toLocaleLowerCase('en').includes(search) &&
      (!query.category || row.category === query.category) &&
      (!query.visibility || row.visibility === query.visibility) &&
      (!query.status || row.status === query.status) &&
      (query.minKcal === null || row.nutrition.kcal >= query.minKcal) &&
      (query.maxKcal === null || row.nutrition.kcal <= query.maxKcal) &&
      (query.minProtein === null || row.nutrition.protein >= query.minProtein),
  );
  function value(row: T): string | number {
    switch (query.sort) {
      case 'name':
      case 'visibility':
      case 'category':
        return row[query.sort];
      case 'servings':
        return 'servings' in row ? row.servings : 0;
      default:
        return row.nutrition[query.sort];
    }
  }
  filtered.sort((a, b) => {
    const left = value(a),
      right = value(b);
    const order =
      typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right), 'en');
    return (query.direction === 'asc' ? order : -order) || a.id.localeCompare(b.id);
  });
  return pageOf(filtered, query.page, query.size);
}
export function validateProduct(product: ProductInput): void {
  if (!product.name.trim() || !productCategories.includes(product.category))
    throw new Error('Enter a name and a valid product category.');
  if (!['Public', 'Private'].includes(product.visibility)) throw new Error('Choose a visibility.');
  if (nutrientKeys.some((key) => !Number.isFinite(product.nutrition[key]) || product.nutrition[key] < 0))
    throw new Error('Nutrition values must be zero or greater.');
}
export function recipeView(recipe: Recipe, products: ReadonlyMap<string, Product>): RecipeView {
  const parts = recipe.ingredients.map((item) => {
    const product = products.get(item.productId);
    if (!product) throw new Error('An ingredient of this recipe is unavailable.');
    return { ...item, product };
  });
  return { ...recipe, parts, nutrition: perServing(parts, recipe.servings) };
}
export function validateRecipe(recipe: RecipeView, original?: Recipe): void {
  if (!recipe.name.trim() || !recipeCategories.includes(recipe.category))
    throw new Error('Enter a name and choose a recipe category.');
  if (!['Public', 'Private'].includes(recipe.visibility)) throw new Error('Choose a visibility.');
  if (!Number.isInteger(recipe.servings) || recipe.servings < 1)
    throw new Error('Servings must be a positive whole number.');
  if (!recipe.parts.length) throw new Error('Add at least one ingredient.');
  if (new Set(recipe.parts.map((part) => part.productId)).size !== recipe.parts.length)
    throw new Error('Each ingredient may appear once.');
  for (const part of recipe.parts) {
    if (!Number.isFinite(part.grams) || part.grams <= 0)
      throw new Error('Ingredient amounts must be greater than zero.');
    if (recipe.visibility === 'Public' && part.product.visibility !== 'Public')
      throw new Error('Public recipes can only contain public ingredients.');
    if (
      part.product.status === 'Archived' &&
      !original?.ingredients.some((item) => item.productId === part.productId)
    )
      throw new Error('Archived products cannot be added to a recipe.');
  }
}
