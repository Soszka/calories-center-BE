import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ProductsApi, RecipesApi } from '../../core/data-access/contracts';
import { initialQuery } from '../../core/domain/catalog';
import {
  CatalogQuery,
  CatalogStatus,
  EntryKind,
  Page,
  Product,
  ProductInput,
  RecipeInput,
  RecipeView,
} from '../../core/models';
import { loadView } from '../../core/ui-state';

@Injectable()
export class FoodBaseService {
  private readonly products = inject(ProductsApi);
  private readonly recipes = inject(RecipesApi);
  readonly tab = signal<EntryKind>('product');
  readonly query = signal<CatalogQuery>({ ...initialQuery });
  readonly rows = loadView(
    computed(() => ({ tab: this.tab(), query: this.query() })),
    ({ tab, query }): Observable<Page<Product | RecipeView>> =>
      tab === 'product' ? this.products.getProducts(query) : this.recipes.getRecipes(query),
  );
  readonly counts = loadView(signal(null), () => {
    const query: CatalogQuery = { ...initialQuery, status: '', size: 1 };
    return forkJoin({
      products: this.products.getProducts(query),
      recipes: this.recipes.getRecipes(query),
    }).pipe(map(({ products, recipes }) => ({ products: products.total, recipes: recipes.total })));
  });
  changeQuery(change: Partial<CatalogQuery>): void {
    this.query.update((q) => ({ ...q, page: 0, ...change }));
  }
  sort(key: CatalogQuery['sort']): void {
    const q = this.query();
    this.changeQuery({ sort: key, direction: q.sort === key && q.direction === 'asc' ? 'desc' : 'asc' });
  }
  saveProduct(id: string | null, data: ProductInput) {
    return id ? this.products.updateProduct(id, data) : this.products.createProduct(data);
  }
  saveRecipe(id: string | null, data: RecipeInput) {
    return this.recipes.saveRecipe(id, data);
  }
  setStatus(id: string, status: CatalogStatus) {
    return this.tab() === 'product'
      ? this.products.setStatus(id, status)
      : this.recipes.setStatus(id, status);
  }
}
