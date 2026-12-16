import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { ProductService } from '../../core/services/product-service';
import { ProductCardComponent } from '../../shared/ui/product-card-component/product-card-component';

@Component({
  selector: 'app-product-detail',
  imports: [ProductCardComponent, RouterLink],
  templateUrl: './product-detail-component.html',
  styleUrl: './product-detail-component.css',
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly id = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('id')))),
    { initialValue: 0 },
  );

  readonly product = computed(() =>
    this.productService.products().find((item) => item.id === this.id()),
  );
  readonly isLoading = this.productService.isLoading;
  readonly error = this.productService.error;
}
