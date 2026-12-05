import { Injectable, inject } from '@angular/core';
import { firstValueFrom, map, switchMap } from 'rxjs';
import { CatalogQuery, CatalogStatus, Product, ProductInput, Recipe, RecipeInput } from '../models';
import { catalogPage, recipeView, validateProduct, validateRecipe } from '../domain/catalog';
import { LocalStore } from '../storage/local-store';
import { ProductsApi, RecipesApi } from './contracts';

function owned<T extends { id: string; ownerId: string }>(rows: T[], id: string, owner: string): T {
  const row = rows.find((item) => item.id === id && item.ownerId === owner);
  if (!row) throw new Error('This item is unavailable for editing.');
  return row;
}
const indexProducts = (products: Product[]) => new Map(products.map((p) => [p.id, p]));

@Injectable()
export class LocalProductsApi extends ProductsApi {
  private readonly store = inject(LocalStore);
  getProducts(query: CatalogQuery) {
    return this.store.read((db) =>
      catalogPage(
        db.products.filter((p) => p.ownerId === db.profile.id || p.visibility === 'Public'),
        query,
      ),
    );
  }
  getByIds(ids: string[]) {
    const requested = new Set(ids);
    return this.store.read((db) =>
      db.products.filter(
        (p) => requested.has(p.id) && (p.visibility === 'Public' || p.ownerId === db.profile.id),
      ),
    );
  }
  createProduct(input: ProductInput) {
    return this.store.write((db) => {
      validateProduct(input);
      db.products.push({
        ...input,
        name: input.name.trim(),
        id: crypto.randomUUID(),
        ownerId: db.profile.id,
        status: 'Active',
      });
    });
  }
  updateProduct(id: string, input: ProductInput) {
    return this.store.write((db) => {
      validateProduct(input);
      const product = owned(db.products, id, db.profile.id);
      if (
        input.visibility === 'Private' &&
        db.recipes.some((r) => r.visibility === 'Public' && r.ingredients.some((i) => i.productId === id))
      )
        throw new Error('This product belongs to a public recipe. Make that recipe private first.');
      Object.assign(product, input, { name: input.name.trim() });
    });
  }
  setStatus(id: string, status: CatalogStatus) {
    return this.store.write((db) => {
      owned(db.products, id, db.profile.id).status = status;
    });
  }
}

@Injectable()
export class LocalRecipesApi extends RecipesApi {
  private readonly store = inject(LocalStore);
  private readonly products = inject(ProductsApi);

  getRecipes(query: CatalogQuery) {
    return this.store
      .read((db) => db.recipes.filter((r) => r.ownerId === db.profile.id || r.visibility === 'Public'))
      .pipe(
        switchMap((recipes) =>
          this.products
            .getByIds([...new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.productId)))])
            .pipe(
              map((products) => {
                const index = indexProducts(products);
                return catalogPage(
                  recipes.map((recipe) => recipeView(recipe, index)),
                  query,
                );
              }),
            ),
        ),
      );
  }
  getById(id: string) {
    return this.store
      .read((db) => {
        const recipe = db.recipes.find(
          (r) => r.id === id && (r.ownerId === db.profile.id || r.visibility === 'Public'),
        );
        if (!recipe) throw new Error('Recipe not found.');
        return recipe;
      })
      .pipe(
        switchMap((recipe) =>
          this.products
            .getByIds(recipe.ingredients.map((i) => i.productId))
            .pipe(map((products) => recipeView(recipe, indexProducts(products)))),
        ),
      );
  }
  saveRecipe(id: string | null, input: RecipeInput) {
    return this.store.write(async (db) => {
      const original = id ? owned(db.recipes, id, db.profile.id) : undefined;
      const recipe: Recipe = {
        ...input,
        name: input.name.trim(),
        id: original?.id ?? crypto.randomUUID(),
        ownerId: db.profile.id,
        status: original?.status ?? 'Active',
      };
      const products = await firstValueFrom(
        this.products.getByIds(input.ingredients.map((i) => i.productId)),
      );
      validateRecipe(recipeView(recipe, indexProducts(products)), original);
      if (original) Object.assign(original, recipe);
      else db.recipes.push(recipe);
    });
  }
  setStatus(id: string, status: CatalogStatus) {
    return this.store.write((db) => {
      owned(db.recipes, id, db.profile.id).status = status;
    });
  }
}
