import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PRODUCT_API_BACKENDS, ProductService } from './core/services/product-service';
import { CartComponent } from './shared/ui/cart-component/cart-component';
import { ProductAssistantComponent } from './features/product-assistant-component/product-assistant-component';

/**
 * Root application component.
 * Renders the top navigation bar (via app.html), the cart drawer,
 * and the router outlet which loads the active route's component.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CartComponent, ProductAssistantComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly productService = inject(ProductService);

  readonly backendOptions = PRODUCT_API_BACKENDS;
  readonly backend = this.productService.backend;
  readonly isLoading = this.productService.isLoading;
  readonly error = this.productService.error;
  readonly statusMessage = computed(() => {
    if (this.error()) {
      return `${this.productService.backendLabel()} unavailable`;
    }
    if (this.isLoading()) {
      return `Loading ${this.productService.backendLabel()}...`;
    }
    const count = this.productService.products().length;
    return `${count} ${count === 1 ? 'product' : 'products'} from ${this.productService.backendLabel()}`;
  });

  onBackendChange(event: Event): void {
    const backend = (event.target as HTMLSelectElement).value;
    if (
      backend === 'springboot' ||
      backend === 'quarkus' ||
      backend === 'micronaut' ||
      backend === 'django' ||
      backend === 'fast' ||
      backend === 'aspnet' ||
      backend === 'nestjs'
    ) {
      this.productService.selectBackend(backend);
    }
  }

  refreshProducts(): void {
    this.productService.refresh();
  }
}
