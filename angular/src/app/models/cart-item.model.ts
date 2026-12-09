import { Product } from './product.model';

/**
 * A product that has been added to the cart.
 * Extends Product with a quantity field tracking how many units are in the cart.
 */
export interface CartItem extends Product {
  quantity: number;
}
