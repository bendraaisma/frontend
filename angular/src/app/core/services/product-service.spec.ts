import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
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

  it('loads the Spring Boot catalogue by default', () => {
    expect(service).toBeTruthy();
    expect(service.backend()).toBe('springboot');
    expect(service.isLoading()).toBe(true);

    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('resolves relative image paths against the configured image base URL', () => {
    httpMock
      .expectOne(environment.productsApi.springboot)
      .flush([{ ...MOCK_PRODUCTS[0], image: 'images/widget.jpg' }]);

    expect(new URL(service.products()[0].image).pathname).toBe('/image/images/widget.jpg');
  });

  it('resolves relative image paths when the image base URL has no trailing slash', () => {
    const originalImageBaseUrl = environment.imageBaseUrl;
    environment.imageBaseUrl = '/image';

    try {
      httpMock
        .expectOne(environment.productsApi.springboot)
        .flush([{ ...MOCK_PRODUCTS[0], image: 'images/widget.jpg' }]);

      expect(new URL(service.products()[0].image).pathname).toBe(
        '/image/images/widget.jpg',
      );
    } finally {
      environment.imageBaseUrl = originalImageBaseUrl;
    }
  });

  it('loads the selected Quarkus catalogue when the backend changes', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.selectBackend('quarkus');

    expect(service.backend()).toBe('quarkus');
    expect(service.products()).toEqual([]);
    expect(service.isLoading()).toBe(true);
    httpMock.expectOne(environment.productsApi.quarkus).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('loads the selected Micronaut catalogue when the backend changes', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.selectBackend('micronaut');

    expect(service.backend()).toBe('micronaut');
    expect(service.isLoading()).toBe(true);
    httpMock.expectOne(environment.productsApi.micronaut).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('loads the selected Django catalogue when the backend changes', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.selectBackend('django');

    expect(service.backend()).toBe('django');
    expect(service.isLoading()).toBe(true);
    httpMock.expectOne(environment.productsApi.django).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('loads the selected FastAPI catalogue when the backend changes', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.selectBackend('fast');

    expect(service.backend()).toBe('fast');
    expect(service.isLoading()).toBe(true);
    httpMock.expectOne(environment.productsApi.fast).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('loads the selected ASP.NET Core catalogue when the backend changes', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.selectBackend('aspnet');

    expect(service.backend()).toBe('aspnet');
    expect(service.isLoading()).toBe(true);
    httpMock.expectOne(environment.productsApi.aspnet).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('loads the selected NestJS catalogue when the backend changes', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.selectBackend('nestjs');

    expect(service.backend()).toBe('nestjs');
    expect(service.isLoading()).toBe(true);
    httpMock.expectOne(environment.productsApi.nestjs).flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
    expect(service.isLoading()).toBe(false);
  });

  it('reloads the currently selected backend when refresh is requested', () => {
    httpMock.expectOne(environment.productsApi.springboot).flush(MOCK_PRODUCTS);

    service.refresh();

    const request = httpMock.expectOne(environment.productsApi.springboot);
    expect(request.request.method).toBe('GET');
    request.flush(MOCK_PRODUCTS);
    expect(service.products()).toEqual(MOCK_PRODUCTS);
  });

  it('surfaces a backend request failure and clears the loading state', () => {
    httpMock
      .expectOne(environment.productsApi.springboot)
      .error(new ProgressEvent('network error'));

    expect(service.isLoading()).toBe(false);
    expect(service.error()).toContain('Spring Boot');
    expect(service.products()).toEqual([]);
  });
});
