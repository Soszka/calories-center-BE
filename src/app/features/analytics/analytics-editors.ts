import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Weight } from '../../core/models';
import { formatDate, offsetDate, today } from '../../core/dates';
import { Feedback, loadView } from '../../core/ui-state';
import { positive, validDate } from '../../shared/form-rules';
import { Modal } from '../../shared/ui';
import { AnalyticsService } from './analytics.service';

@Component({
  selector: 'cc-weight-editor',
  imports: [ReactiveFormsModule, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<cc-modal
    [title]="weight() ? 'Edit weight' : 'Add weight'"
    icon="weight"
    [narrow]="true"
    (dismiss)="closed.emit()"
  >
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="form-grid">
        <label class="field">Date<input type="date" formControlName="date" [max]="now" /></label>
        <label class="field"
          >Weight (kg)<input
            autofocus
            type="number"
            step="any"
            min="0.01"
            formControlName="kg"
            placeholder="0.0"
        /></label>
      </div>
      @if (form.invalid && form.touched) {
        <p class="form-error">Use a positive weight and a date up to today.</p>
      }
      @if (measurements().error) {
        <p class="form-error">{{ measurements().error }}</p>
      }
      <footer class="dialog-actions">
        <button class="btn" type="button" (click)="closed.emit()">Cancel</button
        ><button class="btn primary" [disabled]="form.invalid || !measurements().value || feedback.busy()">
          Save weight
        </button>
      </footer>
    </form>
  </cc-modal>`,
})
export class WeightEditor implements OnInit {
  readonly weight = input<Weight | null>(null);
  readonly closed = output<void>();
  readonly now = today();
  readonly feedback = inject(Feedback);
  private readonly service = inject(AnalyticsService);
  readonly measurements = loadView(signal(null), () => this.service.getWeights());
  readonly form = new FormGroup({
    date: new FormControl(this.now, { nonNullable: true, validators: validDate(undefined, this.now) }),
    kg: new FormControl<number | null>(null, positive),
  });
  ngOnInit(): void {
    const w = this.weight();
    if (w) this.form.patchValue(w);
  }
  save(): void {
    const { date, kg } = this.form.getRawValue();
    if (this.form.invalid || kg === null) return;
    const id = this.weight()?.id ?? null;
    const collision = this.measurements().value?.find((w) => w.date === date && w.id !== id);
    const submit = () =>
      this.feedback.run(
        this.service.saveWeight(id, { date, kg }, collision?.id),
        'Weight measurement saved.',
        () => this.closed.emit(),
      );
    if (collision)
      this.feedback.confirm(
        'Replace existing measurement?',
        formatDate(date) +
          ' already has a measurement of ' +
          collision.kg +
          ' kg. Replace it with ' +
          kg +
          ' kg?',
        'Replace weight',
        submit,
      );
    else submit();
  }
}
@Component({
  selector: 'cc-report-editor',
  imports: [ReactiveFormsModule, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<cc-modal
    title="Export report"
    icon="download"
    [narrow]="true"
    description="Download daily nutrition, energy, goals and weight as CSV."
    (dismiss)="closed.emit()"
  >
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="form-grid">
        <label class="field">From<input type="date" formControlName="from" /></label
        ><label class="field">To<input type="date" formControlName="to" /></label>
      </div>
      @if (form.invalid && form.touched) {
        <p class="form-error">Choose two dates with the end on or after the start.</p>
      }
      <footer class="dialog-actions">
        <button class="btn" type="button" (click)="closed.emit()">Cancel</button
        ><button class="btn primary" [disabled]="form.invalid || feedback.busy()">Download CSV</button>
      </footer>
    </form>
  </cc-modal>`,
})
export class ReportEditor implements OnInit {
  readonly start = input<string | null>(null);
  readonly closed = output<void>();
  readonly feedback = inject(Feedback);
  private readonly service = inject(AnalyticsService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group(
    { from: [offsetDate(today(), -29), validDate()], to: [today(), validDate()] },
    { validators: (group) => (group.get('from')?.value <= group.get('to')?.value ? null : { range: true }) },
  );
  ngOnInit(): void {
    const start = this.start();
    if (start) this.form.controls.from.setValue(start);
  }
  save(): void {
    if (this.form.invalid) return;
    const { from, to } = this.form.getRawValue();
    this.feedback.run(this.service.report(from, to), 'Report downloaded.', (csv) => {
      const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'calories-center-' + from + '-to-' + to + '.csv';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.closed.emit();
    });
  }
}
