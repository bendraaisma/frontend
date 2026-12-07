import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../../models/product.model';
import { ProductService } from './product-service';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'Widget A',
    price: 9.99,
    description: 'A widget.',
    category: 'electronics',
    image: 'https://example.com/img.jpg',
    rating: { rate: 4, count: 100 },
  },
  {
    id: 2,
    title: 'Widget B',
    price: 19.99,
    description: 'Another widget.',
    category: 'clothing',
    image: 'https://example.com/img2.jpg',
    rating: { rate: 3.5, count: 40 },
  },
];

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('products$', () => {
    it('sends a GET request to the configured products API URL', () => {
      service.products$.subscribe();
      const req = httpMock.expectOne(environment.productsApi);
      expect(req.request.method).toBe('GET');
      req.flush(MOCK_PRODUCTS);
    });

    it('emits the product list returned by the API', async () => {
      const promise = firstValueFrom(service.products$);
      httpMock.expectOne(environment.productsApi).flush(MOCK_PRODUCTS);
      expect(await promise).toEqual(MOCK_PRODUCTS);
    });

    it('emits an empty array when the HTTP request fails', async () => {
      const promise = firstValueFrom(service.products$);
      httpMock.expectOne(environment.productsApi).error(new ProgressEvent('network error'));
      expect(await promise).toEqual([]);
    });

    it('does not make additional HTTP requests for repeat subscribers (shareReplay)', () => {
      let firstCount = 0;
      let secondCount = 0;

      service.products$.subscribe(() => firstCount++);
      httpMock.expectOne(environment.productsApi).flush(MOCK_PRODUCTS);

      // Second subscriber receives cached result without triggering a new request.
      service.products$.subscribe(() => secondCount++);
      httpMock.expectNone(environment.productsApi);

      expect(firstCount).toBe(1);
      expect(secondCount).toBe(1);
    });
  });
});
