import { Routes } from '@angular/router';
export const routes: Routes = [
  {
    path: 'dashboard',
    title: 'Dashboard · Calories Center',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'food-base',
    title: 'Food Base · Calories Center',
    loadComponent: () => import('./features/food-base/food-base').then((m) => m.FoodBase),
  },
  {
    path: 'diary',
    title: 'Diary · Calories Center',
    loadComponent: () => import('./features/diary/diary').then((m) => m.Diary),
  },
  {
    path: 'analytics',
    title: 'Form & Analytics · Calories Center',
    loadComponent: () => import('./features/analytics/analytics').then((m) => m.Analytics),
  },
  {
    path: 'profile',
    title: 'Profile & Settings · Calories Center',
    loadComponent: () => import('./features/profile/profile').then((m) => m.ProfilePage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
];
