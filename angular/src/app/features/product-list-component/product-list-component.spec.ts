import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { ProductService } from '../../core/services/product-service';
import { Product } from '../../models/product.model';
import { ProductListComponent } from './product-list-component';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'Fjord Watch',
    price: 149.99,
    description: 'A rugged outdoor watch.',
    category: 'electronics',
    image: 'https://example.com/1.jpg',
    rating: { rate: 4.5, count: 80 },
  },
  {
    id: 2,
    title: 'Nordic Jacket',
    price: 89.99,
    description: 'Warm parka for cold climates.',
    category: "men's clothing",
    image: 'https://example.com/2.jpg',
    rating: { rate: 4, count: 60 },
  },
  {
    id: 3,
    title: 'Silver Necklace',
    price: 45,
    description: 'An elegant silver necklace.',
    category: 'jewelery',
    image: 'https://example.com/3.jpg',
    rating: { rate: 4.3, count: 40 },
  },
];

describe('ProductListComponent', () => {
  let component: ProductListComponent;
  let fixture: ComponentFixture<ProductListComponent>;
  let productServiceMock: {
    products: WritableSignal<Product[]>;
    isLoading: WritableSignal<boolean>;
    error: WritableSignal<string | null>;
    refresh: () => void;
  };

  /** Compiles the module and creates the component. Must be called once per test. */
  async function createComponent(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent],
      providers: [{ provide: ProductService, useValue: productServiceMock }],
    }).compileComponents();
    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(() => {
    localStorage.clear();
    productServiceMock = {
      products: signal<Product[]>([]),
      isLoading: signal(true),
      error: signal<string | null>(null),
      refresh: vi.fn(),
    };
  });

  afterEach(() => localStorage.clear());

  // ---------------------------------------------------------------------------
  // Basic creation
  // ---------------------------------------------------------------------------
  describe('creation', () => {
    beforeEach(async () => createComponent());

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('offers the Android debug APK download while products are loading', () => {
      const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.download-link');
      expect(link.getAttribute('href')).toBe('/download/showcase-debug.apk');
      expect(link.hasAttribute('download')).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Loading state (products not yet received)
  // ---------------------------------------------------------------------------
  describe('loading state', () => {
    beforeEach(async () => createComponent());

    it('isLoading is true while products are still pending', () => {
      expect(component.isLoading()).toBe(true);
    });

    it('shows a loading message in the DOM', () => {
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Loading products...');
    });

    it('isLoading becomes false once products arrive', () => {
      productServiceMock.products.set(MOCK_PRODUCTS);
      productServiceMock.isLoading.set(false);
      fixture.detectChanges();
      expect(component.isLoading()).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // Loaded state
  // ---------------------------------------------------------------------------
  describe('with products loaded', () => {
    beforeEach(async () => {
      await createComponent();
      productServiceMock.products.set(MOCK_PRODUCTS);
      productServiceMock.isLoading.set(false);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    describe('categories computed', () => {
      it('derives unique, alphabetically sorted category names from the products', () => {
        expect(component.categories()).toEqual(['electronics', 'jewelery', "men's clothing"]);
      });
    });

    describe('products computed — filtering', () => {
      it('returns all products when no filter is active', () => {
        expect(component.products().length).toBe(3);
      });

      it('filters by search query (case-insensitive title match)', () => {
        component.searchQuery.set('fjord');
        expect(component.products().length).toBe(1);
        expect(component.products()[0].id).toBe(1);
      });

      it('search query is case-insensitive', () => {
        component.searchQuery.set('NORDIC');
        expect(component.products()).toEqual([MOCK_PRODUCTS[1]]);
      });

      it('returns no products when the search query matches nothing', () => {
        component.searchQuery.set('zzz does not exist xyz');
        expect(component.products().length).toBe(0);
      });

      it('filters by a single selected category', () => {
        component.selectedCategories.set(['electronics']);
        expect(component.products().length).toBe(1);
        expect(component.products()[0].id).toBe(1);
      });

      it('includes products from multiple selected categories', () => {
        component.selectedCategories.set(['electronics', 'jewelery']);
        expect(component.products().length).toBe(2);
      });

      it('applies both search and category filters simultaneously', () => {
        component.searchQuery.set('nordic');
        component.selectedCategories.set(["men's clothing"]);
        expect(component.products().length).toBe(1);
        expect(component.products()[0].id).toBe(2);
      });

      it('returns nothing when search matches a product in the wrong category', () => {
        component.searchQuery.set('fjord');
        component.selectedCategories.set(['jewelery']);
        expect(component.products().length).toBe(0);
      });
    });

    describe('toggleCategory()', () => {
      it('adds a category to selectedCategories', () => {
        component.toggleCategory('electronics');
        expect(component.selectedCategories()).toContain('electronics');
      });

      it('removes a category that is already active', () => {
        component.toggleCategory('electronics');
        component.toggleCategory('electronics');
        expect(component.selectedCategories()).not.toContain('electronics');
      });

      it('does not affect other active categories when one is toggled off', () => {
        component.toggleCategory('electronics');
        component.toggleCategory('jewelery');
        component.toggleCategory('electronics');
        expect(component.selectedCategories()).toEqual(['jewelery']);
      });
    });

    describe('clearSearch()', () => {
      it('resets the search query to an empty string', () => {
        component.searchQuery.set('something');
        component.clearSearch();
        expect(component.searchQuery()).toBe('');
      });
    });

    describe('DOM rendering', () => {
      it('renders a product card for each visible product', () => {
        const cards = fixture.debugElement.queryAll(By.css('app-product-card'));
        expect(cards.length).toBe(3);
      });

      it('shows "No products found." when the filtered list is empty', () => {
        component.searchQuery.set('zzz does not exist xyz');
        fixture.detectChanges();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('No products found.');
      });

      it('renders a category chip for each unique category', () => {
        const chips = fixture.debugElement.queryAll(By.css('.category-chip'));
        expect(chips.length).toBe(3);
      });

      it('applies the "active" class to the chip of a selected category', () => {
        component.toggleCategory('electronics');
        fixture.detectChanges();
        const activeChips = fixture.debugElement.queryAll(By.css('.category-chip.active'));
        expect(activeChips.length).toBe(1);
        expect(activeChips[0].nativeElement.textContent.trim()).toBe('electronics');
      });

      it('clicking a category chip calls toggleCategory', () => {
        const spy = vi.spyOn(component, 'toggleCategory');
        const chip = fixture.debugElement.query(By.css('.category-chip'));
        chip.triggerEventHandler('click', null);
        expect(spy).toHaveBeenCalled();
      });
    });
  });

  // ---------------------------------------------------------------------------
  // localStorage persistence
  // ---------------------------------------------------------------------------
  describe('localStorage persistence', () => {
    it('restores a persisted search query on initialisation', async () => {
      localStorage.setItem('ee_search_query', 'fjord');
      await createComponent();
      expect(component.searchQuery()).toBe('fjord');
    });

    it('restores persisted selected categories on initialisation', async () => {
      localStorage.setItem('ee_selected_categories', JSON.stringify(['electronics']));
      await createComponent();
      expect(component.selectedCategories()).toEqual(['electronics']);
    });

    it('gracefully starts with defaults when localStorage holds corrupt JSON', async () => {
      localStorage.setItem('ee_selected_categories', '{{{invalid');
      await createComponent();
      expect(component.selectedCategories()).toEqual([]);
    });

    it('keeps valid saved categories and rejects non-string entries', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      localStorage.setItem('ee_selected_categories', JSON.stringify(['electronics', null, 2]));
      await createComponent();
      expect(component.selectedCategories()).toEqual(['electronics']);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });

    it('rejects saved category data that is not an array', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      localStorage.setItem('ee_selected_categories', JSON.stringify({ category: 'electronics' }));
      await createComponent();
      expect(component.selectedCategories()).toEqual([]);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });

    it('persists the search query to localStorage when it changes', async () => {
      await createComponent();
      component.searchQuery.set('necklace');
      TestBed.flushEffects();
      expect(localStorage.getItem('ee_search_query')).toBe('necklace');
    });

    it('persists selected categories to localStorage when they change', async () => {
      await createComponent();
      component.toggleCategory('jewelery');
      TestBed.flushEffects();
      const stored = JSON.parse(localStorage.getItem('ee_selected_categories')!);
      expect(stored).toContain('jewelery');
    });
  });
});
