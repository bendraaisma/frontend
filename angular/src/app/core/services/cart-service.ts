import { computed, effect, Injectable, signal } from '@angular/core';
import { CartItem } from '../../models/cart-item.model';
import { Product } from '../../models/product.model';

/** localStorage key used to persist cart contents across sessions. */
const CART_KEY = 'ee_cart_items';

/** Reads persisted cart items from localStorage on startup. Returns an empty
 *  array if nothing is stored or if localStorage is unavailable. */
function loadCartItems(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) {
      return [];
    }
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) {
      console.warn('Saved cart data is invalid.');
      return [];
    }
    const items = stored.filter(isCartItem);
    if (items.length !== stored.length) {
      console.warn('Some saved cart items are invalid.');
    }
    return items;
  } catch {
    console.warn('Could not read saved cart data.');
    return [];
  }
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null
      || !('id' in value) || !('title' in value) || !('price' in value)
      || !('description' in value) || !('category' in value) || !('image' in value)
      || !('quantity' in value) || !('rating' in value)
      || typeof value.rating !== 'object' || value.rating === null
      || !('rate' in value.rating) || !('count' in value.rating)) {
    return false;
  }
  return typeof value.id === 'number' && Number.isFinite(value.id)
    && typeof value.title === 'string'
    && typeof value.price === 'number' && Number.isFinite(value.price) && value.price >= 0
    && typeof value.description === 'string'
    && typeof value.category === 'string'
    && typeof value.image === 'string'
    && typeof value.quantity === 'number' && Number.isSafeInteger(value.quantity) && value.quantity > 0
    && typeof value.rating.rate === 'number' && Number.isFinite(value.rating.rate)
    && typeof value.rating.count === 'number' && Number.isFinite(value.rating.count);
}

interface RemovedCartItem {
  item: CartItem;
  index: number;
}

/**
 * Singleton service that manages the shopping cart state.
 *
 * State is held in Angular signals so any component reading `items` or `total`
 * automatically re-renders when the cart changes. Cart contents are persisted
 * to localStorage so they survive a page refresh.
 */
@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly _items = signal<CartItem[]>(loadCartItems());
  private readonly _pendingUndo = signal<RemovedCartItem | null>(null);

  /** Read-only view of the current cart items. */
  readonly items = this._items.asReadonly();

  /** The most recently removed cart item that can still be restored. */
  readonly pendingUndo = this._pendingUndo.asReadonly();

  /** Derived total price across all items (price × quantity). */
  readonly total = computed(() =>
    this._items().reduce((sum, item) => sum + item.price * item.quantity, 0),
  );

  constructor() {
    // Persist cart to localStorage whenever items change.
    effect(() => {
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(this._items()));
      } catch {
        // localStorage unavailable (e.g. private browsing) — silently ignore.
      }
    });
  }

  private clearPendingUndo(): void {
    this._pendingUndo.set(null);
  }

  /** Adds a product to the cart. If it already exists, increments its quantity. */
  add(product: Product): void {
    this.clearPendingUndo();
    this._items.update((items) => {
      const exists = items.some((item) => item.id === product.id);
      if (exists) {
        return items.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...items, { ...product, quantity: 1 }];
    });
  }

  /** Increments the quantity of a cart item by 1. */
  increment(id: number): void {
    this.clearPendingUndo();
    this._items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, quantity: item.quantity + 1 } : item)),
    );
  }

  /** Decrements the quantity of a cart item by 1, flooring at a minimum of 1. */
  decrement(id: number): void {
    this.clearPendingUndo();
    this._items.update((items) =>
      items.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity - 1) } : item,
      ),
    );
  }

  /** Removes a cart item entirely, regardless of its quantity. */
  remove(id: number): void {
    this._items.update((items) => {
      const removedIndex = items.findIndex((item) => item.id === id);
      if (removedIndex === -1) {
        return items;
      }

      this._pendingUndo.set({
        item: items[removedIndex],
        index: removedIndex,
      });

      return items.filter((item) => item.id !== id);
    });
  }

  /** Restores the most recently removed item to its previous position and quantity. */
  undoLastRemoval(): void {
    const pendingUndo = this._pendingUndo();
    if (!pendingUndo) {
      return;
    }

    this._items.update((items) => {
      const nextItems = [...items];
      const insertAt = Math.min(pendingUndo.index, nextItems.length);
      nextItems.splice(insertAt, 0, pendingUndo.item);
      return nextItems;
    });

    this.clearPendingUndo();
  }
}
