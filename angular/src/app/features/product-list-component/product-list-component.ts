import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../core/services/product-service';
import { ProductCardComponent } from '../../shared/ui/product-card-component/product-card-component';

/** localStorage keys for persisting filter state across page refreshes. */
const SEARCH_KEY = 'ee_search_query';
const CATS_KEY = 'ee_selected_categories';

function loadSearch(): string {
  try {
    return localStorage.getItem(SEARCH_KEY) ?? '';
  } catch {
    return '';
  }
}

function loadCategories(): string[] {
  try {
    const raw = localStorage.getItem(CATS_KEY);
    if (!raw) {
      return [];
    }
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) {
      console.warn('Saved category filters are invalid.');
      return [];
    }
    const categories = stored.filter((category): category is string => typeof category === 'string');
    if (categories.length !== stored.length) {
      console.warn('Some saved category filters are invalid.');
    }
    return categories;
  } catch {
    console.warn('Could not read saved category filters.');
    return [];
  }
}

/**
 * Displays the full product catalogue with search and category filtering.
 *
 * Products and request status are provided by ProductService as signals.
 * Filter state (search query and selected categories) is held in signals and
 * persisted to localStorage so selections survive a page refresh.
 * The filtered product list is derived via a computed signal that reacts
 * automatically whenever the raw products or filter signals change.
 */
@Component({
  selector: 'app-product-list',
  imports: [ProductCardComponent, FormsModule],
  templateUrl: './product-list-component.html',
  styleUrl: './product-list-component.css',
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);

  /** Raw product list and loading state from the selected backend. */
  private readonly _products = this.productService.products;
  readonly hasProducts = computed(() => this._products().length > 0);
  readonly isLoading = this.productService.isLoading;
  readonly error = this.productService.error;

  /** Sorted list of unique category names derived from the loaded products. */
  readonly categories = computed(() =>
    [...new Set(this._products()?.map((p) => p.category) ?? [])].sort((a, b) => a.localeCompare(b)),
  );

  /** Current value of the title search input. Restored from localStorage on init. */
  readonly searchQuery = signal(loadSearch());

  /** Categories the user has toggled on. Restored from localStorage on init. */
  readonly selectedCategories = signal<string[]>(loadCategories());

  /** Products visible after applying the current search and category filters. */
  readonly products = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const cats = this.selectedCategories();
    return (this._products() ?? []).filter((p) => {
      const matchesSearch = !query || p.title.toLowerCase().includes(query);
      const matchesCategory = cats.length === 0 || cats.includes(p.category);
      return matchesSearch && matchesCategory;
    });
  });

  constructor() {
    // Persist filter state to localStorage on every change so it survives refresh.
    effect(() => {
      try {
        localStorage.setItem(SEARCH_KEY, this.searchQuery());
        localStorage.setItem(CATS_KEY, JSON.stringify(this.selectedCategories()));
      } catch {
        // localStorage unavailable — silently ignore.
      }
    });
  }

  /** Adds or removes a category from the active filter set. */
  toggleCategory(category: string): void {
    this.selectedCategories.update((cats) =>
      cats.includes(category) ? cats.filter((c) => c !== category) : [...cats, category],
    );
  }

  /** Clears the title search input. */
  clearSearch(): void {
    this.searchQuery.set('');
  }
}
