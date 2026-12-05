import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CatalogQuery,
  CatalogStatus,
  EntryKind,
  Product,
  RecipeView,
  Visibility,
  productCategories,
  recipeCategories,
} from '../../core/models';
import { initialQuery } from '../../core/domain/catalog';
import { Feedback } from '../../core/ui-state';
import { Icon, Modal, PageState, Pager } from '../../shared/ui';
import { numberText } from '../../shared/format';
import { FoodBaseService } from './food-base.service';
import { ProductEditor } from './product-editor';
import { RecipeEditor } from './recipe-editor';

type Food = Product | RecipeView;
type Dialog =
  | { kind: 'product'; item: Product | null }
  | { kind: 'recipe'; item: RecipeView | null }
  | { kind: 'actions'; item: Food }
  | { kind: 'ingredients'; item: RecipeView };
const styles: Record<string, [string, string]> = {
  Breakfast: ['wheat', 'orange'],
  'Main dish': ['cooking-pot', 'red'],
  Snack: ['pizza', 'orange'],
  Bakery: ['croissant', 'purple'],
  Pasta: ['soup', 'red'],
  Salad: ['salad', 'green'],
  Grains: ['wheat', 'orange'],
  Dairy: ['milk', 'blue'],
  'Meat & fish': ['beef', 'red'],
  Fruit: ['apple', 'green'],
  Vegetables: ['carrot', 'green'],
  Legumes: ['bean', 'orange'],
  'Nuts & seeds': ['nut', 'orange'],
  Oils: ['droplet', 'blue'],
};

@Component({
  selector: 'cc-food-base',
  providers: [FoodBaseService],
  imports: [ReactiveFormsModule, Icon, Modal, PageState, Pager, ProductEditor, RecipeEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './food-base.html',
  styleUrl: './food-base.scss',
})
export class FoodBase {
  readonly service = inject(FoodBaseService);
  readonly feedback = inject(Feedback);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly filters = this.fb.group(
    {
      search: '',
      category: '',
      visibility: this.fb.control<Visibility | ''>(''),
      status: this.fb.control<CatalogStatus | ''>('Active'),
      minKcal: new FormControl<number | null>(null, Validators.min(0)),
      maxKcal: new FormControl<number | null>(null, Validators.min(0)),
      minProtein: new FormControl<number | null>(null, Validators.min(0)),
    },
    {
      validators: (group) => {
        const min: number | null = group.get('minKcal')?.value;
        const max: number | null = group.get('maxKcal')?.value;
        return min != null && max != null && min > max ? { calorieRange: true } : null;
      },
    },
  );
  readonly advanced = signal(false);
  readonly dialog = signal<Dialog | null>(null);
  readonly fmt = numberText;
  readonly recipeTab = computed(() => this.service.tab() === 'recipe');
  readonly categories = computed(() => (this.recipeTab() ? recipeCategories : productCategories));
  readonly columns = computed(() => {
    const basis = this.recipeTab() ? 'serving' : '100 g';
    const cols: { key: CatalogQuery['sort']; label: string }[] = [
      { key: 'name', label: this.recipeTab() ? 'Recipe' : 'Product' },
      { key: 'category', label: 'Category' },
    ];
    if (this.recipeTab()) cols.push({ key: 'servings', label: 'Servings' });
    return cols.concat([
      { key: 'kcal', label: 'kcal / ' + basis },
      { key: 'protein', label: 'Protein' },
      { key: 'carbs', label: 'Carbs' },
      { key: 'fat', label: 'Fat' },
      { key: 'visibility', label: 'Visibility' },
    ]);
  });
  constructor() {
    this.filters.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.filters.valid) this.service.changeQuery(this.filters.getRawValue());
    });
  }
  switchTab(tab: EntryKind): void {
    if (this.service.tab() === tab) return;
    this.service.tab.set(tab);
    this.filters.reset();
    this.service.query.set({ ...initialQuery });
    this.advanced.set(false);
  }
  category(name: string): [string, string] {
    return styles[name] ?? ['layers', 'neutral'];
  }
  openItem(item: Food): void {
    this.dialog.set('servings' in item ? { kind: 'ingredients', item } : { kind: 'product', item });
  }
  edit(item: Food): void {
    this.dialog.set('servings' in item ? { kind: 'recipe', item } : { kind: 'product', item });
  }
  status(item: Food): void {
    this.dialog.set(null);
    const archive = item.status === 'Active';
    const apply = () =>
      this.feedback.run(
        this.service.setStatus(item.id, archive ? 'Archived' : 'Active'),
        archive ? 'Item archived.' : 'Item restored.',
      );
    if (archive)
      this.feedback.confirm(
        'Archive ' + item.name + '?',
        'This removes it from new selections. Existing recipes and diary entries keep their data.',
        'Archive',
        apply,
      );
    else apply();
  }
}
