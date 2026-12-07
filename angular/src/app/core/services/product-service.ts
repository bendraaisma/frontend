import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, of, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../../models/product.model';

/**
 * Fetches the product catalogue from the configured API endpoint.
 * The response is shared and replayed so multiple subscribers receive the
 * same cached result without triggering additional HTTP requests.
 */
@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly http = inject(HttpClient);

  /** Emits the full product list once, then caches it for subsequent subscribers.
   *  Falls back to an empty array if the request fails. */
  readonly products$ = this.http.get<Product[]>(environment.productsApi).pipe(
    shareReplay(1),
    catchError(() => of([] as Product[])),
  );
}
