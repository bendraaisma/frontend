import { Routes } from '@angular/router';
import { ProductDetailComponent } from './features/product-detail-component/product-detail-component';
import { ProductListComponent } from './features/product-list-component/product-list-component';

/** Application route definitions.
 *  The default path renders the product catalogue. */
export const routes: Routes = [
  {
    path: 'products/:id',
    component: ProductDetailComponent,
  },
  {
    path: '',
    component: ProductListComponent,
  },
];
