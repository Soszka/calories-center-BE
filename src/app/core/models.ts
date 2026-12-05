export type DayKey = string;
export type Visibility = 'Public' | 'Private';
export type CatalogStatus = 'Active' | 'Archived';
export type EntryKind = 'product' | 'recipe';

export interface Nutrition {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const productCategories = [
  'Grains',
  'Dairy',
  'Meat & fish',
  'Fruit',
  'Vegetables',
  'Legumes',
  'Nuts & seeds',
  'Oils',
  'Bakery',
  'Other',
];
export const recipeCategories = ['Breakfast', 'Main dish', 'Snack', 'Bakery', 'Pasta', 'Salad'];

interface CatalogIdentity {
  id: string;
  ownerId: string;
  status: CatalogStatus;
}

export interface ProductInput {
  name: string;
  category: string;
  brand: string;
  visibility: Visibility;
  nutrition: Nutrition; // Per 100 g, independently of label rounding.
}
export interface Product extends ProductInput, CatalogIdentity {}

export interface Ingredient {
  productId: string;
  grams: number; // For the entire recipe.
}
export interface RecipeInput {
  name: string;
  category: string;
  visibility: Visibility;
  servings: number;
  ingredients: Ingredient[];
}
export interface Recipe extends RecipeInput, CatalogIdentity {}
export interface IngredientDetail extends Ingredient {
  product: Product;
}
export interface RecipeView extends Recipe {
  parts: IngredientDetail[];
  nutrition: Nutrition; // Per serving.
}

export interface CatalogQuery {
  search: string;
  category: string;
  visibility: Visibility | '';
  status: CatalogStatus | '';
  minKcal: number | null;
  maxKcal: number | null;
  minProtein: number | null;
  sort: 'name' | 'category' | 'servings' | 'kcal' | 'protein' | 'carbs' | 'fat' | 'visibility';
  direction: 'asc' | 'desc';
  page: number; // Zero-based.
  size: number;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface DiaryEntry {
  id: string;
  sourceId: string;
  kind: EntryKind;
  name: string;
  quantity: number; // Grams for products, servings for recipes.
  unitNutrition: Nutrition; // Snapshot per 100 g or per serving.
}
export interface Meal {
  id: string;
  name: string;
  entries: DiaryEntry[];
}
export interface EnergyRecord {
  active: number;
  resting: number;
  updatedAt: string;
  source: 'demo' | 'manual';
}
export interface DiaryDay {
  date: DayKey;
  status: 'Open' | 'Closed';
  meals: Meal[];
  energy: EnergyRecord | null;
}

export interface Weight {
  id: string;
  date: DayKey;
  kg: number;
}
export interface WeightInput {
  date: DayKey;
  kg: number;
}
export interface GoalInput extends Nutrition {
  targetKg: number;
  targetDate: DayKey;
}
export interface Goal extends GoalInput {
  id: string;
  effectiveFrom: DayKey;
  startKg: number | null;
}

export const activityFactors = {
  Sedentary: 1.2,
  Light: 1.375,
  Moderate: 1.55,
  High: 1.725,
  'Very high': 1.9,
};
export type ActivityLevel = keyof typeof activityFactors;
export interface PersonalInfo {
  name: string;
  birthDate: DayKey;
  sex: 'Female' | 'Male';
  heightCm: number;
}
export interface Profile extends PersonalInfo {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  activity: ActivityLevel;
}
export interface DeviceSettings {
  dark: boolean;
  signedIn: boolean;
}
export interface Database {
  version: 1;
  profile: Profile;
  goals: Goal[];
  products: Product[];
  recipes: Recipe[];
  days: DiaryDay[];
  weights: Weight[];
  settings: DeviceSettings;
}
