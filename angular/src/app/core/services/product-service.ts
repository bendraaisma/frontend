import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../../models/product.model';

export const PRODUCT_API_BACKENDS = [
  { value: 'springboot', language: 'Java', label: 'Spring Boot' },
  { value: 'quarkus', language: 'Java', label: 'Quarkus' },
  { value: 'micronaut', language: 'Java', label: 'Micronaut' },
  { value: 'django', language: 'Python', label: 'Django' },
  { value: 'fast', language: 'Python', label: 'FastAPI' },
  { value: 'aspnet', language: 'C#', label: 'ASP.NET Core' },
  { value: 'nestjs', language: 'Node.js', label: 'NestJS' },
] as const;

export type ProductApiBackend = (typeof PRODUCT_API_BACKENDS)[number]['value'];

export interface ProductBackendSelection {
  readonly backend: ProductApiBackend;
}

export const BACKEND_LABELS: Record<ProductApiBackend, string> = {
  springboot: 'Spring Boot',
  quarkus: 'Quarkus',
  micronaut: 'Micronaut',
  django: 'Django',
  fast: 'FastAPI',
  aspnet: 'ASP.NET Core',
  nestjs: 'NestJS',
};

/**
 * Fetches the product catalogue from the selected backend and exposes its
 * products and request status to the application.
 */
@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private activeRequest?: Subscription;
  private readonly selection = signal<ProductBackendSelection>({ backend: 'springboot' });

  readonly backendSelection = this.selection.asReadonly();
  readonly backend = computed(() => this.selection().backend);
  readonly backendLabel = computed(() => BACKEND_LABELS[this.backend()]);
  readonly products = signal<Product[]>([]);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.refresh();
  }

  /** Selects a backend and loads its catalogue. */
  selectBackend(backend: ProductApiBackend): void {
    if (backend === this.backend()) {
      return;
    }

    this.selection.set({ backend });
    this.products.set([]);
    this.refresh();
  }

  /** Reloads the catalogue from the currently selected backend. */
  refresh(): void {
    this.activeRequest?.unsubscribe();
    const backend = this.backend();
    this.isLoading.set(true);
    this.error.set(null);

    this.activeRequest = this.http.get<Product[]>(environment.productsApi[backend]).subscribe({
      next: (products) => {
        const imageBaseUrlValue = environment.imageBaseUrl.endsWith('/')
          ? environment.imageBaseUrl
          : `${environment.imageBaseUrl}/`;
        const imageBaseUrl = new URL(imageBaseUrlValue, window.location.origin);
        this.products.set(
          products.map((product) => ({
            ...product,
            image: new URL(product.image, imageBaseUrl).toString(),
          })),
        );
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set(
          `Could not load products from ${BACKEND_LABELS[backend]}. Check that the backend is running and try again.`,
        );
        this.isLoading.set(false);
      },
    });
  }
}
