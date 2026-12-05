import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DiaryDay, Meal } from '../../core/models';
import { entryTotal } from '../../core/domain/nutrition';
import { Feedback } from '../../core/ui-state';
import { DatePicker, Icon, Meter, PageState } from '../../shared/ui';
import { numberText, percent } from '../../shared/format';
import { DiaryService } from './diary.service';
import { MealEditor } from './meal-editor';
import { EnergyEditor } from './energy-editor';

@Component({
  selector: 'cc-diary',
  providers: [DiaryService],
  imports: [DatePicker, Icon, Meter, PageState, MealEditor, EnergyEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './diary.html',
  styleUrl: './diary.scss',
})
export class Diary {
  readonly service = inject(DiaryService);
  readonly feedback = inject(Feedback);
  readonly expanded = signal('');
  readonly editing = signal<{ date: string; meal: Meal | null } | null>(null);
  readonly energyDay = signal<DiaryDay | null>(null);
  readonly fmt = numberText;
  readonly percent = percent;
  readonly entryTotal = entryTotal;
  mealIcon(name: string): [string, string] {
    const icons: Record<string, [string, string]> = {
      breakfast: ['sunrise', 'orange'],
      lunch: ['soup', 'blue'],
      dinner: ['cooking-pot', 'purple'],
      snack: ['apple', 'green'],
    };
    return icons[name.toLowerCase()] ?? ['utensils', 'purple'];
  }
  remove(date: string, meal: Meal): void {
    this.feedback.confirm(
      'Delete ' + meal.name + '?',
      'The meal and its entries will be removed from this day.',
      'Delete meal',
      () => this.feedback.run(this.service.deleteMeal(date, meal.id), 'Meal deleted.'),
    );
  }
  copy(day: DiaryDay): void {
    if (day.meals.length) {
      this.feedback.notify('Copying requires an empty, open day.', true);
      return;
    }
    this.feedback.confirm(
      'Copy the previous day?',
      'Copy its meals and portions into this diary. Burned calories stay with their original day.',
      'Copy meals',
      () => this.feedback.run(this.service.copy(day.date), 'Meals copied.'),
    );
  }
  toggleDay(day: DiaryDay): void {
    const close = day.status === 'Open';
    this.feedback.confirm(
      close ? 'Close this day?' : 'Reopen this day?',
      close
        ? 'Closing locks food entries. You can still update burned calories or reopen the day.'
        : 'You will be able to edit this day’s meals again.',
      close ? 'Close day' : 'Reopen day',
      () => this.feedback.run(this.service.close(day.date, close), close ? 'Day closed.' : 'Day reopened.'),
    );
  }
}
