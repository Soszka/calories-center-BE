import { Injectable, inject } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { DiaryApi, GoalsApi, MealInput } from '../../core/data-access/contracts';
import { goalOn } from '../../core/domain/progress';
import { dailyIntake, mealTotal } from '../../core/domain/nutrition';
import { SelectedDay, loadView } from '../../core/ui-state';

@Injectable()
export class DiaryService {
  private readonly diary = inject(DiaryApi);
  private readonly goals = inject(GoalsApi);
  readonly selected = inject(SelectedDay);
  readonly view = loadView(this.selected.date, (date) =>
    forkJoin({ day: this.diary.getDay(date), goals: this.goals.getGoals() }).pipe(
      map(({ day, goals }) => ({
        day,
        goal: goalOn(goals, date),
        intake: dailyIntake(day.meals),
        meals: day.meals.map((meal) => ({ ...meal, total: mealTotal(meal) })),
      })),
    ),
  );
  saveMeal(date: string, id: string | null, input: MealInput) {
    return this.diary.saveMeal(date, id, input);
  }
  deleteMeal(date: string, id: string) {
    return this.diary.removeMeal(date, id);
  }
  copy(date: string) {
    return this.diary.copyPreviousDay(date);
  }
  close(date: string, closed: boolean) {
    return this.diary.setClosed(date, closed);
  }
  energy(date: string, active: number, resting: number) {
    return this.diary.updateEnergy(date, active, resting);
  }
}
