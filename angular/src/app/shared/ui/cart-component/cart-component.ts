import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CartService } from '../../../core/services/cart-service';

/**
 * Shopping cart drawer displayed above the product list.
 *
 * Features:
 * - Toggle button to show or hide the cart panel.
 * - Displays all items currently in the cart with their title, quantity, and line total.
 * - Per-item controls: increment quantity, decrement quantity (minimum 1), and remove.
 * - Shows the cart total at the bottom.
 * - Cart state is managed by CartService (signals) and persisted to localStorage.
 */
@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe],
  templateUrl: './cart-component.html',
  styleUrl: './cart-component.css',
})
export class CartComponent {
  private readonly cart = inject(CartService);

  /** Current list of items in the cart. */
  readonly items = this.cart.items;

  /** Derived total price across all items. */
  readonly total = this.cart.total;

  /** The most recently removed item that can be restored. */
  readonly pendingUndo = this.cart.pendingUndo;

  /** Convenience signal for the removed item displayed in the undo message. */
  readonly removedItem = computed(() => this.pendingUndo()?.item ?? null);

  /** Controls whether the cart panel is visible or hidden. */
  readonly isVisible = signal(false);

  readonly itemCount = computed(() =>
    this.items().reduce((count, item) => count + item.quantity, 0),
  );

  private readonly drawer = viewChild.required<ElementRef<HTMLDialogElement>>('drawer');

  /** Calculates the line total for a single cart item (price × quantity). */
  lineTotal(price: number, quantity: number): number {
    return price * quantity;
  }

  /** Delegates to CartService to increment the quantity of an item. */
  increment(id: number): void {
    this.cart.increment(id);
  }

  /** Delegates to CartService to decrement the quantity of an item (min 1). */
  decrement(id: number): void {
    this.cart.decrement(id);
  }

  /** Delegates to CartService to remove an item from the cart entirely. */
  remove(id: number): void {
    this.cart.remove(id);
  }

  /** Restores the most recently removed item, if one is available. */
  undoLastRemoval(): void {
    this.cart.undoLastRemoval();
  }

  /** Shows or hides the cart panel. */
  toggleVisibility(): void {
    if (this.isVisible()) {
      this.close();
    } else {
      this.drawer().nativeElement.showModal();
      this.isVisible.set(true);
    }
  }

  close(): void {
    this.drawer().nativeElement.close();
    this.isVisible.set(false);
  }

  onClose(): void {
    this.isVisible.set(false);
  }
}
