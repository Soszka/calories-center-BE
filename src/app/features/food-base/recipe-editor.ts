import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Product, RecipeView, Visibility, recipeCategories } from '../../core/models';
import { perServing } from '../../core/domain/nutrition';
import { Feedback } from '../../core/ui-state';
import { FoodChoice, FoodPicker, nutritionLabels } from '../../shared/food-picker';
import { positive, requiredName, whole } from '../../shared/form-rules';
import { numberText } from '../../shared/format';
import { Icon, Modal } from '../../shared/ui';
import { FoodBaseService } from './food-base.service';

type IngredientForm = FormGroup<{ product: FormControl<Product>; grams: FormControl<number> }>;
@Component({
  selector: 'cc-recipe-editor',
  imports: [Modal, Icon, FoodPicker, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recipe-editor.html',
  styleUrl: './recipe-editor.scss',
})
export class RecipeEditor implements OnInit {
  readonly recipe = input<RecipeView | null>(null);
  readonly closed = output<void>();
  readonly categories = recipeCategories;
  readonly labels = nutritionLabels;
  readonly fmt = numberText;
  readonly feedback = inject(Feedback);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly foods = inject(FoodBaseService);
  readonly ingredients = this.fb.array<IngredientForm>([], Validators.required);
  readonly form = this.fb.group({
    name: ['', requiredName],
    category: ['Main dish'],
    visibility: this.fb.control<Visibility>('Private'),
    servings: [1, [positive, whole]],
    ingredients: this.ingredients,
  });
  private readonly changes = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly parts = computed(() => {
    this.changes();
    return this.ingredients.getRawValue().map((row) => ({ ...row, productId: row.product.id }));
  });
  readonly excluded = computed(() => this.parts().map((row) => row.productId));
  readonly isPublic = computed(() => {
    this.changes();
    return this.form.controls.visibility.value === 'Public';
  });
  readonly privateIngredient = computed(
    () => this.isPublic() && this.parts().some((row) => row.product.visibility === 'Private'),
  );
  readonly nutrition = computed(() => perServing(this.parts(), this.form.controls.servings.value));
  ngOnInit(): void {
    const recipe = this.recipe();
    if (!recipe) return;
    this.form.patchValue({
      name: recipe.name,
      category: recipe.category,
      visibility: recipe.visibility,
      servings: recipe.servings,
    });
    recipe.parts.forEach((row) => this.add(row.product, row.grams));
  }
  add(item: FoodChoice, grams = 100): void {
    if (
      !('brand' in item) ||
      this.ingredients.controls.some((row) => row.controls.product.value.id === item.id)
    )
      return;
    this.ingredients.push(this.fb.group({ product: this.fb.control(item), grams: [grams, positive] }));
  }
  save(): void {
    if (this.form.invalid || this.privateIngredient()) return;
    const value = this.form.getRawValue();
    const ingredients = value.ingredients.map((row) => ({ productId: row.product.id, grams: row.grams }));
    this.feedback.run(
      this.foods.saveRecipe(this.recipe()?.id ?? null, { ...value, ingredients }),
      'Recipe saved.',
      () => this.closed.emit(),
    );
  }
}
