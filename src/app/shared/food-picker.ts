import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Observable, map } from 'rxjs';
import { ProductsApi, RecipesApi } from '../core/data-access/contracts';
import { initialQuery } from '../core/domain/catalog';
import { EntryKind, Nutrition, Product, RecipeView } from '../core/models';
import { loadView } from '../core/ui-state';
import { Icon } from './ui';
import { numberText } from './format';

export type FoodChoice = Product | RecipeView;
@Injectable({ providedIn: 'root' })
export class FoodLookup {
  private readonly products = inject(ProductsApi);
  private readonly recipes = inject(RecipesApi);
  search(kind: EntryKind, search: string, publicOnly: boolean): Observable<FoodChoice[]> {
    const query = {
      ...initialQuery,
      search,
      visibility: publicOnly ? ('Public' as const) : ('' as const),
      size: 25,
    };
    return kind === 'product'
      ? this.products.getProducts(query).pipe(map((page) => page.items))
      : this.recipes.getRecipes(query).pipe(map((page) => page.items));
  }
}
@Component({
  selector: 'cc-food-picker',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="picker" (focusout)="leave($event)" (keydown.escape)="escape($event)">
    <div class="search-box">
      <cc-icon name="search" [size]="17" />
      <input
        #search
        type="text"
        role="combobox"
        autocomplete="off"
        [attr.aria-label]="'Search ' + kind() + 's'"
        aria-autocomplete="list"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="open() && options()[cursor()] ? listId + '-' + cursor() : null"
        [placeholder]="'Search for a ' + kind() + '…'"
        [value]="chosen()?.name ?? term()"
        (focus)="open.set(true)"
        (input)="type(search.value)"
        (keydown)="key($event)"
      />
    </div>
    <button class="btn soft" type="button" [disabled]="!chosen()" (click)="add()">
      <cc-icon name="plus" [size]="17" />Add
    </button>
    @if (open()) {
      <div class="choices" role="listbox" [id]="listId" [attr.aria-label]="kind() + ' results'">
        @for (item of options(); track item.id; let i = $index) {
          <button
            type="button"
            role="option"
            [id]="listId + '-' + i"
            [attr.aria-selected]="cursor() === i"
            (mousedown)="$event.preventDefault()"
            (click)="choose(item)"
          >
            <span>{{ item.name }}</span><small
              >{{ fmt(item.nutrition.kcal) }} kcal / {{ kind() === 'product' ? '100 g' : 'serving' }}</small
            >
          </button>
        } @empty {
          <p>{{ results().error || (results().loading ? 'Searching…' : 'No matching items.') }}</p>
        }
      </div>
    }
  </div>`,
  styles: `
    .picker {
      position: relative;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
    }
    .choices {
      position: relative;
      grid-column: 1/-1;
      max-height: 174px;
      overflow: auto;
      z-index: 1;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 4px;
    }
    .choices button {
      display: flex;
      width: 100%;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 8px 10px;
      text-align: left;
      background: none;
      border: 0;
      border-radius: 6px;
      font-size: 0.88rem;
    }
    .choices button:hover,
    .choices button[aria-selected='true'] {
      background: var(--accent-soft);
    }
    small,
    p {
      color: var(--muted);
    }
    p {
      padding: 9px;
      font-size: 0.85rem;
    }
  `,
})
export class FoodPicker {
  readonly kind = input<EntryKind>('product');
  readonly publicOnly = input(false);
  readonly excluded = input<string[]>([]);
  readonly picked = output<FoodChoice>();
  readonly term = signal('');
  readonly chosen = signal<FoodChoice | null>(null);
  readonly open = signal(false);
  readonly cursor = signal(-1);
  readonly listId = 'foods-' + crypto.randomUUID();
  readonly fmt = numberText;
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly lookup = inject(FoodLookup);
  readonly results = loadView(
    computed(() => ({ kind: this.kind(), term: this.term(), publicOnly: this.publicOnly() })),
    (p) => this.lookup.search(p.kind, p.term, p.publicOnly),
  );
  readonly options = computed(() =>
    (this.results().value ?? []).filter((row) => !this.excluded().includes(row.id)),
  );
  constructor() {
    effect(() => {
      this.kind();
      this.publicOnly();
      this.chosen.set(null);
      this.term.set('');
      this.open.set(false);
    });
  }
  type(term: string): void {
    this.chosen.set(null);
    this.term.set(term);
    this.cursor.set(-1);
    this.open.set(true);
  }
  choose(item: FoodChoice): void {
    this.chosen.set(item);
    this.open.set(false);
  }
  add(): void {
    const item = this.chosen();
    if (!item || this.excluded().includes(item.id)) return;
    this.picked.emit(item);
    this.chosen.set(null);
    this.term.set('');
    this.open.set(false);
  }
  leave(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
  escape(event: Event): void {
    if (this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.open.set(false);
    }
  }
  key(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.open.set(true);
      this.cursor.update((i) =>
        Math.max(0, Math.min(this.options().length - 1, i + (event.key === 'ArrowDown' ? 1 : -1))),
      );
      document.getElementById(this.listId + '-' + this.cursor())?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && this.open()) {
      event.preventDefault();
      const match = this.options()[Math.max(0, this.cursor())];
      if (match) this.choose(match);
    }
  }
}

export interface NutritionSummary {
  label: string;
  key: keyof Nutrition;
  unit: string;
}
export const nutritionLabels: NutritionSummary[] = [
  { label: 'Calories', key: 'kcal', unit: 'kcal' },
  { label: 'Protein', key: 'protein', unit: 'g' },
  { label: 'Carbs', key: 'carbs', unit: 'g' },
  { label: 'Fat', key: 'fat', unit: 'g' },
];
