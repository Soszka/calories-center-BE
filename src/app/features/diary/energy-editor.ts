import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DiaryDay } from '../../core/models';
import { Feedback } from '../../core/ui-state';
import { nonnegative } from '../../shared/form-rules';
import { Modal } from '../../shared/ui';
import { DiaryService } from './diary.service';

@Component({
  selector: 'cc-energy-editor',
  imports: [Modal, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<cc-modal
    title="Update burned calories"
    icon="flame"
    description="Enter the recorded expenditure for this day."
    [narrow]="true"
    (dismiss)="closed.emit()"
  >
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="form-grid">
        <label class="field"
          >Active calories (kcal)<input type="number" min="0" step="any" formControlName="active"
        /></label>
        <label class="field"
          >Resting calories (kcal)<input type="number" min="0" step="any" formControlName="resting"
        /></label>
      </div>
      @if (form.touched && form.invalid) {
        <p class="form-error">Enter zero or more calories for each field.</p>
      }
      <footer class="dialog-actions">
        <button class="btn" type="button" (click)="closed.emit()">Cancel</button>
        <button class="btn primary" [disabled]="form.invalid || feedback.busy()">Save calories</button>
      </footer>
    </form></cc-modal
  >`,
})
export class EnergyEditor implements OnInit {
  readonly day = input.required<DiaryDay>();
  readonly closed = output<void>();
  readonly feedback = inject(Feedback);
  private readonly diary = inject(DiaryService);
  readonly form = new FormGroup({
    active: new FormControl<number | null>(null, nonnegative),
    resting: new FormControl<number | null>(null, nonnegative),
  });
  ngOnInit(): void {
    const energy = this.day().energy;
    if (energy) this.form.patchValue(energy);
  }
  save(): void {
    const { active, resting } = this.form.getRawValue();
    if (this.form.invalid || active === null || resting === null) return;
    this.feedback.run(this.diary.energy(this.day().date, active, resting), 'Burned calories updated.', () =>
      this.closed.emit(),
    );
  }
}
