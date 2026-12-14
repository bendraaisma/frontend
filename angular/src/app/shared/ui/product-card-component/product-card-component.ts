import { CurrencyPipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { CartService } from '../../../core/services/cart-service';
import { Product } from '../../../models/product.model';

/**
 * Displays a single product as a card.
 *
 * Features:
 * - Shows the product image, title, description, price, and an "Add to Cart" button.
 * - Title is clamped to 3 lines with a native tooltip showing the full text on hover.
 * - Description is clamped to 3 lines when the card is in its default (collapsed) state.
 *   A "Show more / Show less" toggle lets the user expand the card to read the full description.
 * - Responsive cards with consistently sized product images.
 */
@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe],
  templateUrl: './product-card-component.html',
  styleUrl: './product-card-component.css',
})
export class ProductCardComponent {
  private readonly cart = inject(CartService);

  /** The product data passed in by the parent component. */
  readonly product = input.required<Product>();

  /** Whether the card is in expanded mode showing the full description. */
  readonly isExpanded = signal(false);
  readonly feedback = signal('');

  /**
   * Converts a numeric rating (0–5) into an array of 5 star states used to
   * render filled, half, and empty star glyphs in the template.
   */
  stars(rate: number): ('full' | 'half' | 'empty')[] {
    return Array.from({ length: 5 }, (_, i) => {
      if (rate >= i + 1) return 'full';
      if (rate >= i + 0.5) return 'half';
      return 'empty';
    });
  }

  /** Adds this product to the cart (increments quantity if already present). */
  addToCart(): void {
    this.cart.add(this.product());
    const quantity = this.cart
      .items()
      .reduce((count, item) => (item.id === this.product().id ? item.quantity : count), 0);
    this.feedback.set(`${this.product().title} added to cart. Quantity in cart: ${quantity}.`);
  }

  /** Toggles the card between its collapsed and expanded description state. */
  toggleDescription(): void {
    this.isExpanded.update((expanded) => !expanded);
  }
}
