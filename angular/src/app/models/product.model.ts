/** A product returned from the Fake Store API. */
export interface Product {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  /** URL to the product image. */
  image: string;
  rating: {
    rate: number;
    count: number;
  };
}
