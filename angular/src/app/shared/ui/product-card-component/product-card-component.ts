import { CurrencyPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { CartService } from '../../../core/services/cart-service';
import { Product } from '../../../models/product.model';

/**
 * Displays a single product as a card.
 *
 * Features:
 * - Shows the product image, title, description, price, and an "Add to Cart" button.
 * - Title is clamped to 3 lines with a native tooltip showing the full text on hover.
 * - Description is clamped to 3 lines when the card is in its default (collapsed) state.
 *   A "Show more / Show less" toggle appears when the text overflows, allowing the
 *   user to expand the card to read the full description.
 * - Responsive fixed heights adapted for mobile, tablet, and desktop breakpoints.
 */
@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe],
  templateUrl: './product-card-component.html',
  styleUrl: './product-card-component.css',
})
export class ProductCardComponent {
  private readonly cart = inject(CartService);

  /** Reference to the description paragraph used to detect text overflow. */
  private readonly descriptionRef = viewChild<ElementRef<HTMLParagraphElement>>('descriptionRef');

  /** The product data passed in by the parent component. */
  readonly product = input.required<Product>();

  /** Whether the description text is visually truncated (overflows its clamped height). */
  readonly isClamped = signal(false);

  /** Whether the card is in expanded mode showing the full description. */
  readonly isExpanded = signal(false);

  constructor() {
    // After the first render, check whether the description paragraph has been
    // clamped by comparing its scrollable height to its visible height.
    afterNextRender(() => {
      const el = this.descriptionRef()?.nativeElement;
      if (el) {
        this.isClamped.set(el.scrollHeight > el.clientHeight);
      }
    });
  }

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
  }

  /** Toggles the card between its collapsed and expanded description state. */
  toggleDescription(): void {
    this.isExpanded.update((expanded) => !expanded);
  }
}
