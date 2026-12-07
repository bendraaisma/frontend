import { Routes } from '@angular/router';
import { ProductListComponent } from './features/product-list-component/product-list-component';

/** Application route definitions.
 *  The default path renders the product catalogue. */
export const routes: Routes = [
  {
    path: '',
    component: ProductListComponent,
  },
];
