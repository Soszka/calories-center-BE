import { Database, activityFactors } from '../models';
import { isDate } from '../dates';

type Check = (value: unknown) => boolean;
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
const shape =
  (fields: Record<string, Check>): Check =>
  (value) =>
    object(value) && Object.entries(fields).every(([key, check]) => check(value[key]));
const list =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);
const text: Check = (v) => typeof v === 'string';
const number: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const positive: Check = (v) => number(v) && Number(v) > 0;
const bool: Check = (v) => typeof v === 'boolean';
const oneOf =
  (...values: unknown[]): Check =>
  (v) =>
    values.includes(v);
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const nutrients = { kcal: number, protein: number, carbs: number, fat: number };
const identity = {
  id: text,
  name: text,
  ownerId: text,
  category: text,
  visibility: oneOf('Public', 'Private'),
  status: oneOf('Archived', 'Active'),
};
const entry = shape({
  id: text,
  sourceId: text,
  name: text,
  kind: oneOf('product', 'recipe'),
  quantity: positive,
  unitNutrition: shape(nutrients),
});

const databaseShape = shape({
  version: oneOf(1),
  settings: shape({ dark: bool, signedIn: bool }),
  profile: shape({
    id: text,
    name: text,
    birthDate: isDate,
    sex: oneOf('Male', 'Female'),
    heightCm: positive,
    email: text,
    role: oneOf('USER', 'ADMIN'),
    activity: oneOf(...Object.keys(activityFactors)),
  }),
  products: list(shape({ ...identity, brand: text, nutrition: shape(nutrients) })),
  recipes: list(
    shape({
      ...identity,
      servings: (v) => positive(v) && Number.isInteger(v),
      ingredients: list(shape({ productId: text, grams: positive })),
    }),
  ),
  days: list(
    shape({
      date: isDate,
      status: oneOf('Open', 'Closed'),
      meals: list(shape({ id: text, name: text, entries: list(entry) })),
      energy: nullable(
        shape({
          active: number,
          resting: number,
          updatedAt: (v) => typeof v === 'string' && Number.isFinite(Date.parse(v)),
          source: oneOf('demo', 'manual'),
        }),
      ),
    }),
  ),
  weights: list(shape({ id: text, date: isDate, kg: positive })),
  goals: list(
    shape({
      ...nutrients,
      id: text,
      effectiveFrom: isDate,
      targetDate: isDate,
      startKg: nullable(positive),
      targetKg: positive,
    }),
  ),
});
export const isDatabase = (value: unknown): value is Database => databaseShape(value);
