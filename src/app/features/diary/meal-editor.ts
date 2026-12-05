import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { DiaryEntry, EntryKind, Meal } from '../../core/models';
import { entryTotal, snapshot, totalNutrition } from '../../core/domain/nutrition';
import { Feedback } from '../../core/ui-state';
import { FoodChoice, FoodPicker } from '../../shared/food-picker';
import { positive, requiredName } from '../../shared/form-rules';
import { numberText } from '../../shared/format';
import { Icon, Modal } from '../../shared/ui';
import { DiaryService } from './diary.service';

type EntryForm = FormGroup<{
  entry: FormControl<DiaryEntry>;
  quantity: FormControl<number>;
  historical: FormControl<boolean>;
}>;

@Component({
  selector: 'cc-meal-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Modal, Icon, FoodPicker],
  templateUrl: './meal-editor.html',
  styles: `
    .mode {
      display: flex;
      gap: 6px;
      margin: 12px 0;
    }
    .entry {
      display: grid;
      grid-template-columns: 1fr 96px 34px;
      gap: 8px;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid var(--line);
    }
    .entry strong,
    .entry small {
      display: block;
    }
    .entry strong {
      font-size: 0.92rem;
    }
    .entry small {
      color: var(--muted);
    }
    .entry label {
      display: grid;
      gap: 2px;
      font-size: 0.75rem;
      color: var(--muted);
    }
    .entry input {
      height: 34px;
    }
    .total {
      display: flex;
      justify-content: space-between;
      background: var(--accent-soft);
      padding: 13px;
      border-radius: 9px;
      margin-top: 16px;
    }
    .total strong {
      color: var(--accent);
    }
  `,
})
export class MealEditor implements OnInit {
  readonly meal = input<Meal | null>(null);
  readonly date = input.required<string>();
  readonly closed = output<void>();
  readonly kind = signal<EntryKind>('product');
  readonly fmt = numberText;
  readonly feedback = inject(Feedback);
  private readonly service = inject(DiaryService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly entries = this.fb.array<EntryForm>([], Validators.required);
  readonly form = this.fb.group({ name: ['', requiredName], entries: this.entries });
  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly total = computed(() => {
    this.values();
    return totalNutrition(
      this.entries.getRawValue().map((row) => entryTotal({ ...row.entry, quantity: row.quantity })),
    );
  });
  ngOnInit(): void {
    const meal = this.meal();
    if (!meal) return;
    this.form.controls.name.setValue(meal.name);
    meal.entries.forEach((entry) => this.append(entry, true));
  }
  add(item: FoodChoice): void {
    this.append(snapshot(this.kind(), item, this.kind() === 'product' ? 100 : 1), false);
  }
  private append(entry: DiaryEntry, historical: boolean): void {
    this.entries.push(
      this.fb.group({
        entry: this.fb.control(entry),
        quantity: [entry.quantity, positive],
        historical: [historical],
      }),
    );
  }
  remove(i: number): void {
    const row = this.entries.at(i).getRawValue();
    if (row.historical)
      this.feedback.confirm(
        'Remove this entry?',
        row.entry.name + ' will be removed when you save the meal.',
        'Remove entry',
        () => this.entries.removeAt(i),
      );
    else this.entries.removeAt(i);
  }
  save(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const entries = value.entries.map(({ entry, quantity, historical }) => ({
      id: historical ? entry.id : undefined,
      sourceId: entry.sourceId,
      kind: entry.kind,
      quantity,
    }));
    this.feedback.run(
      this.service.saveMeal(this.date(), this.meal()?.id ?? null, { name: value.name, entries }),
      'Meal saved.',
      () => this.closed.emit(),
    );
  }
}
