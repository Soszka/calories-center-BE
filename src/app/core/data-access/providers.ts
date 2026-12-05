import { Provider } from '@angular/core';
import { DiaryApi, GoalsApi, ProductsApi, ProfileApi, RecipesApi, WeightApi } from './contracts';
import { LocalProductsApi, LocalRecipesApi } from './catalog.local';
import { LocalDiaryApi } from './diary.local';
import { LocalGoalsApi, LocalProfileApi, LocalWeightApi } from './profile.local';
import { DashboardApi, LocalDashboardApi } from './dashboard.api';
import { AnalyticsApi, LocalAnalyticsApi } from './analytics.api';

export const dataProviders: Provider[] = [
  { provide: ProductsApi, useClass: LocalProductsApi },
  { provide: RecipesApi, useClass: LocalRecipesApi },
  { provide: DiaryApi, useClass: LocalDiaryApi },
  { provide: GoalsApi, useClass: LocalGoalsApi },
  { provide: WeightApi, useClass: LocalWeightApi },
  { provide: ProfileApi, useClass: LocalProfileApi },
  { provide: DashboardApi, useClass: LocalDashboardApi },
  { provide: AnalyticsApi, useClass: LocalAnalyticsApi },
];
