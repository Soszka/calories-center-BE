import { Database, DayKey, DiaryDay, Goal, Product, Recipe, RecipeView, Weight } from '../models';
import { offsetDate, today } from '../dates';
import { recipeView } from '../domain/catalog';
import { dailyIntake, snapshot } from '../domain/nutrition';

const ownerId = 'demo-user';
type FoodLabel = [
  id: string,
  name: string,
  category: string,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  brand?: string,
];
const labels: FoodLabel[] = [
  ['p01', 'Rolled oats', 'Grains', 379, 13.2, 67.7, 6.5, 'Morningside'],
  ['p02', 'Banana', 'Fruit', 89, 1.1, 22.8, 0.3],
  ['p03', 'Greek yogurt', 'Dairy', 73, 10, 3.8, 2, 'Plain · 2%'],
  ['p04', 'Chicken breast', 'Meat & fish', 165, 31, 0, 3.6],
  ['p05', 'Brown rice, cooked', 'Grains', 123, 2.7, 25.6, 1],
  ['p06', 'Extra virgin olive oil', 'Oils', 884, 0, 0, 100],
  ['p07', 'Broccoli', 'Vegetables', 34, 2.8, 6.6, 0.4],
  ['p08', 'Lean minced beef', 'Meat & fish', 176, 20, 0, 10],
  ['p09', 'Brioche bun', 'Bakery', 285, 8, 48, 7],
  ['p10', 'Cheddar', 'Dairy', 403, 25, 1.3, 33],
  ['p11', 'Cherry tomatoes', 'Vegetables', 18, 0.9, 3.9, 0.2],
  ['p12', 'Cucumber', 'Vegetables', 15, 0.7, 3.6, 0.1],
  ['p13', 'Feta', 'Dairy', 265, 14, 4, 21],
  ['p14', 'Wholewheat spaghetti, dry', 'Grains', 348, 14, 67, 2.5],
  ['p15', 'Tomato passata', 'Vegetables', 32, 1.5, 5.2, 0.4],
  ['p16', 'Egg', 'Other', 143, 12.6, 0.7, 9.5],
  ['p17', 'Cottage cheese', 'Dairy', 98, 11, 3.4, 4.3],
  ['p18', 'Almonds', 'Nuts & seeds', 579, 21.2, 21.6, 49.9],
  ['p19', 'Blueberries', 'Fruit', 57, 0.7, 14.5, 0.3],
  ['p20', 'Baked potato', 'Vegetables', 93, 2.5, 21.2, 0.1],
  ['p21', 'Sourdough bread', 'Bakery', 240, 9, 47, 1.5, 'Local bakery'],
  ['p22', 'Chickpeas, cooked', 'Legumes', 164, 8.9, 27.4, 2.6],
  ['p23', 'Peanut butter', 'Nuts & seeds', 588, 25, 20, 50, 'Crunchy'],
  ['p24', 'Salmon fillet', 'Meat & fish', 208, 20, 0, 13],
  ['p25', 'Avocado', 'Fruit', 160, 2, 8.5, 14.7],
  ['p26', 'Apple', 'Fruit', 52, 0.3, 13.8, 0.2],
  ['p27', 'Skyr', 'Dairy', 62, 11, 4, 0.2, 'Natural'],
  ['p28', 'Toasted granola', 'Grains', 455, 10, 58, 18, 'Homemade'],
];
type RecipeLabel = [
  id: string,
  name: string,
  category: string,
  servings: number,
  ingredients: [string, number][],
];
const dishes: RecipeLabel[] = [
  [
    'r01',
    'Banana oatmeal',
    'Breakfast',
    1,
    [
      ['p01', 65],
      ['p02', 110],
      ['p03', 160],
      ['p23', 12],
    ],
  ],
  [
    'r02',
    'Chicken bowl',
    'Main dish',
    2,
    [
      ['p04', 300],
      ['p05', 360],
      ['p07', 160],
      ['p06', 16],
    ],
  ],
  [
    'r03',
    'Double smash burger',
    'Main dish',
    1,
    [
      ['p08', 180],
      ['p09', 85],
      ['p10', 30],
      ['p11', 35],
    ],
  ],
  [
    'r04',
    'Greek salad',
    'Salad',
    2,
    [
      ['p11', 250],
      ['p12', 160],
      ['p13', 140],
      ['p06', 16],
      ['p22', 120],
    ],
  ],
  [
    'r05',
    'Protein pancakes',
    'Breakfast',
    2,
    [
      ['p01', 100],
      ['p16', 110],
      ['p17', 200],
      ['p02', 90],
    ],
  ],
  [
    'r06',
    'Spaghetti bowl',
    'Pasta',
    1,
    [
      ['p14', 85],
      ['p08', 120],
      ['p15', 130],
      ['p06', 7],
    ],
  ],
  [
    'r07',
    'Chicken & potatoes',
    'Main dish',
    1,
    [
      ['p04', 160],
      ['p20', 240],
      ['p06', 12],
    ],
  ],
  [
    'r08',
    'Salmon rice bowl',
    'Main dish',
    1,
    [
      ['p24', 160],
      ['p05', 180],
      ['p25', 55],
      ['p12', 60],
    ],
  ],
  [
    'r09',
    'Cottage cheese toast',
    'Snack',
    1,
    [
      ['p21', 75],
      ['p17', 100],
      ['p11', 60],
    ],
  ],
  [
    'r10',
    'Blueberry yogurt bowl',
    'Breakfast',
    1,
    [
      ['p03', 200],
      ['p19', 90],
      ['p18', 22],
      ['p01', 25],
    ],
  ],
  [
    'r11',
    'Avocado toast',
    'Snack',
    1,
    [
      ['p21', 80],
      ['p25', 70],
      ['p16', 50],
    ],
  ],
  [
    'r12',
    'Granola & skyr',
    'Breakfast',
    1,
    [
      ['p27', 170],
      ['p28', 45],
      ['p19', 60],
    ],
  ],
];

function demoDay(
  date: DayKey,
  index: number,
  products: Map<string, Product>,
  recipes: Map<string, RecipeView>,
): DiaryDay {
  const productEntry = (id: string, grams: number) => snapshot('product', products.get(id)!, grams);
  const recipeEntry = (id: string, servings = 1) => snapshot('recipe', recipes.get(id)!, servings);
  const meals = [
    { name: 'Breakfast', entries: [recipeEntry(['r01', 'r05', 'r10'][index % 3])] },
    { name: 'Lunch', entries: [recipeEntry(index % 2 ? 'r08' : 'r02'), productEntry('p26', 140)] },
    { name: 'Dinner', entries: [recipeEntry(['r06', 'r07', 'r03'][index % 3]), productEntry('p07', 80)] },
    { name: 'Snack', entries: [productEntry('p27', 180), productEntry('p18', 24 + (index % 6))] },
  ].map((meal, i) => ({ ...meal, id: date + '-meal-' + i }));
  const resting = 1635 + (index % 5) * 17;
  const differences = [-76, -235, 128, -344, -174, 92, 181];
  const active = Math.max(100, Math.round(dailyIntake(meals).kcal - resting - differences[index % 7]));
  return {
    date,
    meals,
    status: index === 0 ? 'Open' : 'Closed',
    energy: { active, resting, source: 'demo', updatedAt: date + 'T09:45:00.000Z' },
  };
}

export function demoData(date = today()): Database {
  const products: Product[] = labels.map(([id, name, category, kcal, protein, carbs, fat, brand]) => ({
    id,
    name,
    category,
    nutrition: { kcal, protein, carbs, fat },
    brand: brand ?? '',
    ownerId,
    visibility: ['p27', 'p28'].includes(id) ? 'Private' : 'Public',
    status: 'Active',
  }));
  const recipes: Recipe[] = dishes.map(([id, name, category, servings, ingredients]) => ({
    id,
    name,
    category,
    servings,
    ingredients: ingredients.map(([productId, grams]) => ({ productId, grams })),
    visibility: ['r03', 'r08', 'r12'].includes(id) ? 'Private' : 'Public',
    ownerId,
    status: 'Active',
  }));
  const productMap = new Map(products.map((p) => [p.id, p]));
  const recipeMap = new Map(recipes.map((r) => [r.id, recipeView(r, productMap)]));
  const days = Array.from({ length: 42 }, (_, i) => demoDay(offsetDate(date, -i), i, productMap, recipeMap));
  const weights: Weight[] = [
    96.5, 96.9, 96.8, 97.3, 97.2, 97.7, 97.9, 98.2, 98.1, 98.7, 99.1, 99.5, 100.1, 100.3, 100.9,
  ].map((kg, i) => ({ id: 'w' + (i + 1), date: offsetDate(date, -i * 3 - Math.floor(i / 4)), kg }));
  const base: Goal = {
    id: 'g01',
    effectiveFrom: offsetDate(date, -70),
    kcal: 2600,
    protein: 150,
    carbs: 280,
    fat: 85,
    startKg: 101,
    targetKg: 85,
    targetDate: offsetDate(date, 158),
  };
  return {
    version: 1,
    products,
    recipes,
    weights,
    days,
    goals: [
      base,
      {
        ...base,
        id: 'g02',
        effectiveFrom: offsetDate(date, -9),
        kcal: 2300,
        protein: 160,
        carbs: 235,
        fat: 80,
      },
    ],
    profile: {
      id: ownerId,
      name: 'Demo User',
      birthDate: '1998-12-12',
      sex: 'Male',
      heightCm: 179,
      email: 'demo@example.com',
      role: 'USER',
      activity: 'Moderate',
    },
    settings: { dark: false, signedIn: true },
  };
}
