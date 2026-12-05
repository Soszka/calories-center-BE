import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Product, Visibility, productCategories } from '../../core/models';
import { Feedback } from '../../core/ui-state';
import { nonnegative, requiredName } from '../../shared/form-rules';
import { Modal } from '../../shared/ui';
import { nutritionLabels } from '../../shared/food-picker';
import { FoodBaseService } from './food-base.service';

@Component({
  selector: 'cc-product-editor',
  imports: [Modal, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<cc-modal
    [title]="product() ? 'Edit product' : 'Add product'"
    icon="database"
    description="Enter the nutrition values from the label, per 100 g."
    (dismiss)="closed.emit()"
  >
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="form-grid">
        <label class="field full"
          >Product name<input autofocus formControlName="name" maxlength="120" placeholder="e.g. Rolled oats"
        /></label>
        <label class="field"
          >Category<select formControlName="category">
            @for (c of categories; track c) {
              <option [value]="c">{{ c }}</option>
            }
          </select></label
        >
        <label class="field"
          >Visibility<select formControlName="visibility">
            <option>Private</option>
            <option>Public</option>
          </select></label
        >
        <label class="field full">Brand (optional)<input formControlName="brand" maxlength="120" /></label>
      </div>
      <hr class="divider" />
      <div class="form-grid" formGroupName="nutrition">
        @for (item of labels; track item.key) {
          <label class="field"
            >{{ item.label }} ({{ item.unit }} / 100 g)
            <input type="number" min="0" step="any" [formControlName]="item.key"
          /></label>
        }
      </div>
      @if (form.invalid && form.touched) {
        <p class="form-error">Enter a product name and a non-negative number for each nutrition value.</p>
      }
      <footer class="dialog-actions">
        <button type="button" class="btn" (click)="closed.emit()">Cancel</button>
        <button class="btn primary" [disabled]="form.invalid || feedback.busy()">Save product</button>
      </footer>
    </form></cc-modal
  >`,
})
export class ProductEditor implements OnInit {
  readonly product = input<Product | null>(null);
  readonly closed = output<void>();
  readonly categories = productCategories;
  readonly labels = nutritionLabels;
  readonly feedback = inject(Feedback);
  private readonly foods = inject(FoodBaseService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({
    name: ['', requiredName],
    category: ['Grains', Validators.required],
    brand: [''],
    visibility: this.fb.control<Visibility>('Private'),
    nutrition: this.fb.group({
      kcal: [0, nonnegative],
      protein: [0, nonnegative],
      carbs: [0, nonnegative],
      fat: [0, nonnegative],
    }),
  });
  ngOnInit(): void {
    const product = this.product();
    if (product) this.form.patchValue(product);
  }
  save(): void {
    if (this.form.invalid) return;
    this.feedback.run(
      this.foods.saveProduct(this.product()?.id ?? null, this.form.getRawValue()),
      'Product saved.',
      () => this.closed.emit(),
    );
  }
}
