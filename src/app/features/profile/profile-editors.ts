import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Goal, PersonalInfo } from '../../core/models';
import { today } from '../../core/dates';
import { Feedback } from '../../core/ui-state';
import { positive, requiredName, validDate } from '../../shared/form-rules';
import { Modal } from '../../shared/ui';
import { ProfileService } from './profile.service';

@Component({
  selector: 'cc-personal-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Modal],
  template: `<cc-modal title="Edit profile" icon="user-round" (dismiss)="closed.emit()">
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="form-grid">
        <label class="field full">Name<input autofocus formControlName="name" maxlength="120" /></label>
        <label class="field"
          >Date of birth<input type="date" formControlName="birthDate" [max]="now"
        /></label>
        <label class="field"
          >Sex<select formControlName="sex">
            <option>Female</option>
            <option>Male</option>
          </select></label
        >
        <label class="field"
          >Height (cm)<input type="number" step="any" min="1" formControlName="heightCm"
        /></label>
      </div>
      @if (form.invalid && form.touched) {
        <p class="form-error">Enter a name, a valid birth date and a positive height.</p>
      }
      <footer class="dialog-actions">
        <button class="btn" type="button" (click)="closed.emit()">Cancel</button
        ><button class="btn primary" [disabled]="form.invalid || feedback.busy()">Save profile</button>
      </footer>
    </form>
  </cc-modal>`,
})
export class PersonalEditor implements OnInit {
  readonly profile = input.required<PersonalInfo>();
  readonly closed = output<void>();
  readonly now = today();
  readonly feedback = inject(Feedback);
  private readonly service = inject(ProfileService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({
    name: ['', requiredName],
    birthDate: ['', validDate(undefined, this.now)],
    sex: this.fb.control<PersonalInfo['sex']>('Male'),
    heightCm: [0, positive],
  });
  ngOnInit(): void {
    this.form.patchValue(this.profile());
  }
  save(): void {
    if (this.form.valid)
      this.feedback.run(this.service.updateProfile(this.form.getRawValue()), 'Profile updated.', () =>
        this.closed.emit(),
      );
  }
}
@Component({
  selector: 'cc-goal-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Modal],
  template: `<cc-modal
    title="Edit goals"
    icon="target"
    description="New goals take effect today. Earlier days keep their targets."
    (dismiss)="closed.emit()"
  >
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="form-grid">
        <label class="field full"
          >Daily calorie goal (kcal)<input autofocus type="number" min="1" step="any" formControlName="kcal"
        /></label>
        <label class="field"
          >Target weight (kg)<input type="number" min="0.1" step="any" formControlName="targetKg"
        /></label>
        <label class="field">Target date<input type="date" [min]="now" formControlName="targetDate" /></label>
      </div>
      <hr class="divider" />
      <div class="form-grid three">
        <label class="field">Protein (g)<input type="number" step="any" formControlName="protein" /></label>
        <label class="field">Carbs (g)<input type="number" step="any" formControlName="carbs" /></label>
        <label class="field">Fat (g)<input type="number" step="any" formControlName="fat" /></label>
      </div>
      @if (form.invalid && form.touched) {
        <p class="form-error">Use positive values and a target date today or later.</p>
      }
      <footer class="dialog-actions">
        <button class="btn" type="button" (click)="closed.emit()">Cancel</button
        ><button class="btn primary" [disabled]="form.invalid || feedback.busy()">Save goals</button>
      </footer>
    </form>
  </cc-modal>`,
})
export class GoalEditor implements OnInit {
  readonly goal = input<Goal | null>(null);
  readonly closed = output<void>();
  readonly now = today();
  readonly feedback = inject(Feedback);
  private readonly service = inject(ProfileService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({
    kcal: [0, positive],
    targetKg: [0, positive],
    targetDate: ['', validDate(this.now)],
    protein: [0, positive],
    carbs: [0, positive],
    fat: [0, positive],
  });
  ngOnInit(): void {
    const goal = this.goal();
    if (goal) this.form.patchValue(goal);
  }
  save(): void {
    if (this.form.valid)
      this.feedback.run(this.service.updateGoals(this.form.getRawValue()), 'Goals saved from today.', () =>
        this.closed.emit(),
      );
  }
}
