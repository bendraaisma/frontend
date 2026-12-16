import { TestBed } from '@angular/core/testing';
import { CartItem } from '../../models/cart-item.model';
import { Product } from '../../models/product.model';
import { CartService } from './cart-service';
import { vi } from 'vitest';

const PRODUCT_A: Product = {
  id: 1,
  title: 'Widget A',
  price: 10,
  description: 'A basic widget.',
  category: 'widgets',
  image: 'https://example.com/a.jpg',
  rating: { rate: 4, count: 50 },
};

const PRODUCT_B: Product = {
  id: 2,
  title: 'Widget B',
  price: 25,
  description: 'A premium widget.',
  category: 'gadgets',
  image: 'https://example.com/b.jpg',
  rating: { rate: 4.5, count: 100 },
};

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  afterEach(() => localStorage.clear());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('add()', () => {
    it('adds a new product with quantity 1', () => {
      service.add(PRODUCT_A);
      expect(service.items()).toEqual([{ ...PRODUCT_A, quantity: 1 }]);
    });

    it('increments the quantity when the same product is added again', () => {
      service.add(PRODUCT_A);
      service.increment(PRODUCT_A.id);
      expect(service.items().length).toBe(1);
      expect(service.items()[0].quantity).toBe(2);
    });

    it('keeps separate entries for different products', () => {
      service.add(PRODUCT_A);
      service.add(PRODUCT_B);
      expect(service.items().length).toBe(2);
    });
  });

  describe('increment()', () => {
    it('increases the target item quantity by 1', () => {
      service.add(PRODUCT_A);
      service.increment(PRODUCT_A.id);
      expect(service.items()[0].quantity).toBe(2);
    });

    it('does not change the quantity of other items', () => {
      service.add(PRODUCT_A);
      service.add(PRODUCT_B);
      service.increment(PRODUCT_A.id);
      const b = service.items().find((i) => i.id === PRODUCT_B.id)!;
      expect(b.quantity).toBe(1);
    });
  });

  describe('decrement()', () => {
    it('decreases the target item quantity by 1', () => {
      service.add(PRODUCT_A);
      service.increment(PRODUCT_A.id); // quantity becomes 2
      service.decrement(PRODUCT_A.id);
      expect(service.items()[0].quantity).toBe(1);
    });

    it('does not decrease quantity below 1', () => {
      service.add(PRODUCT_A);
      service.decrement(PRODUCT_A.id);
      expect(service.items()[0].quantity).toBe(1);
    });
  });

  describe('remove()', () => {
    it('removes the targeted item from the cart', () => {
      service.add(PRODUCT_A);
      service.remove(PRODUCT_A.id);
      expect(service.items()).toEqual([]);
    });

    it('does not affect other items', () => {
      service.add(PRODUCT_A);
      service.add(PRODUCT_B);
      service.remove(PRODUCT_A.id);
      expect(service.items().length).toBe(1);
      expect(service.items()[0].id).toBe(PRODUCT_B.id);
    });

    it('stores the removed item for undo with its previous quantity', () => {
      service.add(PRODUCT_A);
      service.increment(PRODUCT_A.id);
      service.remove(PRODUCT_A.id);

      expect(service.pendingUndo()?.item).toEqual({ ...PRODUCT_A, quantity: 2 });
    });

    it('replaces the pending undo item when another removal happens', () => {
      service.add(PRODUCT_A);
      service.add(PRODUCT_B);

      service.remove(PRODUCT_A.id);
      service.remove(PRODUCT_B.id);

      expect(service.pendingUndo()?.item.id).toBe(PRODUCT_B.id);
    });
  });

  describe('undoLastRemoval()', () => {
    it('restores the most recently removed item with its previous quantity', () => {
      service.add(PRODUCT_A);
      service.increment(PRODUCT_A.id);

      service.remove(PRODUCT_A.id);
      service.undoLastRemoval();

      expect(service.items()).toEqual([{ ...PRODUCT_A, quantity: 2 }]);
    });

    it('restores the removed item to its previous position', () => {
      service.add(PRODUCT_A);
      service.add(PRODUCT_B);

      service.remove(PRODUCT_A.id);
      service.undoLastRemoval();

      expect(service.items().map((item) => item.id)).toEqual([PRODUCT_A.id, PRODUCT_B.id]);
    });

    it('clears the pending undo after restoration', () => {
      service.add(PRODUCT_A);
      service.remove(PRODUCT_A.id);

      service.undoLastRemoval();

      expect(service.pendingUndo()).toBeNull();
    });

    it('does nothing when there is no pending undo', () => {
      service.add(PRODUCT_A);

      service.undoLastRemoval();

      expect(service.items()).toEqual([{ ...PRODUCT_A, quantity: 1 }]);
    });
  });

  describe('pending undo lifecycle', () => {
    it('clears pending undo on the next non-remove cart change', () => {
      service.add(PRODUCT_A);
      service.add(PRODUCT_B);
      service.remove(PRODUCT_A.id);

      service.increment(PRODUCT_B.id);

      expect(service.pendingUndo()).toBeNull();
    });

    it('clears pending undo when adding a new item', () => {
      service.add(PRODUCT_A);
      service.remove(PRODUCT_A.id);

      service.add(PRODUCT_B);

      expect(service.pendingUndo()).toBeNull();
    });
  });

  describe('total', () => {
    it('returns 0 when the cart is empty', () => {
      expect(service.total()).toBe(0);
    });

    it('sums price × quantity across all items', () => {
      service.add(PRODUCT_A); // 10.00 × 1
      service.add(PRODUCT_B); // 25.00 × 1
      service.increment(PRODUCT_A.id); // 10.00 × 2
      // total = 10 * 2 + 25 * 1 = 45
      expect(service.total()).toBeCloseTo(45, 2);
    });

    it('updates reactively when items change', () => {
      expect(service.total()).toBe(0);
      service.add(PRODUCT_A);
      expect(service.total()).toBeCloseTo(10, 2);
      service.remove(PRODUCT_A.id);
      expect(service.total()).toBe(0);
      service.undoLastRemoval();
      expect(service.total()).toBeCloseTo(10, 2);
    });
  });

  describe('localStorage persistence', () => {
    it('starts with an empty cart when localStorage has no data', () => {
      expect(service.items()).toEqual([]);
    });

    it('persists items to localStorage when the cart changes', () => {
      service.add(PRODUCT_A);
      TestBed.tick();
      const stored: CartItem[] = JSON.parse(localStorage.getItem('ee_cart_items')!);
      expect(stored.length).toBe(1);
      expect(stored[0].id).toBe(PRODUCT_A.id);
      expect(stored[0].quantity).toBe(1);
    });

    it('loads existing cart items from localStorage on initialisation', () => {
      const saved: CartItem[] = [{ ...PRODUCT_B, quantity: 3 }];
      localStorage.setItem('ee_cart_items', JSON.stringify(saved));
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      const freshService = TestBed.inject(CartService);
      expect(freshService.items().length).toBe(1);
      expect(freshService.items()[0].quantity).toBe(3);
    });

    it('starts with an empty cart when localStorage contains corrupt JSON', () => {
      localStorage.setItem('ee_cart_items', '{{{invalid json');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      const freshService = TestBed.inject(CartService);
      expect(freshService.items()).toEqual([]);
    });

    it('keeps valid saved items and rejects malformed entries', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const valid = { ...PRODUCT_A, quantity: 2 };
      localStorage.setItem('ee_cart_items', JSON.stringify([valid, { ...valid, quantity: -1 }, null]));
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});

      expect(TestBed.inject(CartService).items()).toEqual([valid]);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });

    it('rejects saved cart data that is not an array', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      localStorage.setItem('ee_cart_items', JSON.stringify({ items: [] }));
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});

      expect(TestBed.inject(CartService).items()).toEqual([]);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });
  });
});
