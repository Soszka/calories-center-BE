import { Observable } from 'rxjs';
import {
  ActivityLevel,
  CatalogQuery,
  CatalogStatus,
  DayKey,
  DiaryDay,
  EntryKind,
  Goal,
  GoalInput,
  Page,
  PersonalInfo,
  Product,
  ProductInput,
  Profile,
  RecipeInput,
  RecipeView,
  Weight,
  WeightInput,
} from '../models';

export abstract class ProductsApi {
  abstract getProducts(query: CatalogQuery): Observable<Page<Product>>;
  abstract getByIds(ids: string[]): Observable<Product[]>;
  abstract createProduct(input: ProductInput): Observable<void>;
  abstract updateProduct(id: string, input: ProductInput): Observable<void>;
  abstract setStatus(id: string, status: CatalogStatus): Observable<void>;
}
export abstract class RecipesApi {
  abstract getRecipes(query: CatalogQuery): Observable<Page<RecipeView>>;
  abstract getById(id: string): Observable<RecipeView>;
  abstract saveRecipe(id: string | null, input: RecipeInput): Observable<void>;
  abstract setStatus(id: string, status: CatalogStatus): Observable<void>;
}
export interface EntryInput {
  id?: string;
  sourceId: string;
  kind: EntryKind;
  quantity: number;
}
export interface MealInput {
  name: string;
  entries: EntryInput[];
}
export abstract class DiaryApi {
  abstract getDay(date: DayKey): Observable<DiaryDay>;
  abstract getDays(from: DayKey, to: DayKey): Observable<DiaryDay[]>;
  abstract saveMeal(date: DayKey, id: string | null, input: MealInput): Observable<void>;
  abstract removeMeal(date: DayKey, id: string): Observable<void>;
  abstract copyPreviousDay(date: DayKey): Observable<void>;
  abstract setClosed(date: DayKey, closed: boolean): Observable<void>;
  abstract updateEnergy(date: DayKey, active: number, resting: number): Observable<void>;
}
export abstract class WeightApi {
  abstract getWeights(): Observable<Weight[]>;
  abstract saveWeight(id: string | null, input: WeightInput, replaceId?: string): Observable<void>;
  abstract deleteWeight(id: string): Observable<void>;
}
export abstract class GoalsApi {
  abstract getGoals(): Observable<Goal[]>;
  abstract updateGoals(input: GoalInput): Observable<void>;
}
export abstract class ProfileApi {
  abstract getProfile(): Observable<Profile>;
  abstract updateProfile(input: PersonalInfo): Observable<void>;
  abstract setActivity(level: ActivityLevel): Observable<void>;
}
