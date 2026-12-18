import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { App } from './app';
import { AiAssistantService } from './core/services/ai-assistant-service';
import type { ProductApiBackend } from './core/services/product-service';
import { ProductService } from './core/services/product-service';
import type { Product } from './models/product.model';

const MOCK_PRODUCT: Product = {
  id: 1,
  title: 'Widget',
  price: 9.99,
  description: 'A widget.',
  category: 'electronics',
  image: 'https://example.com/widget.jpg',
  rating: { rate: 4, count: 10 },
};

describe('App', () => {
  const backend = signal<ProductApiBackend>('springboot');
  const productServiceMock = {
    backend,
    backendSelection: computed(() => ({ backend: backend() })),
    products: signal<Product[]>([]),
    isLoading: signal(false),
    error: signal<string | null>(null),
    backendLabel: signal('Spring Boot'),
    selectBackend: vi.fn(),
    refresh: vi.fn(),
  };

  beforeEach(async () => {
    localStorage.clear();
    productServiceMock.backend.set('springboot');
    productServiceMock.products.set([]);
    productServiceMock.isLoading.set(false);
    productServiceMock.error.set(null);
    productServiceMock.backendLabel.set('Spring Boot');
    productServiceMock.selectBackend.mockClear();
    productServiceMock.refresh.mockClear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: productServiceMock },
        {
          provide: AiAssistantService,
          useValue: {
            getStatus: () => of({ available: false, status: 'DISABLED', message: null }),
            chat: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the Showcase brand name in the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement.querySelector('.ee-header__name');
    expect(el?.textContent).toContain('Showcase');
  });

  it('renders the "Product Demo" label in the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement.querySelector('.ee-header__product');
    expect(el?.textContent).toContain('Product Demo');
  });

  it('labels the backend implementation selector', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('label[for="backend-select"]').textContent)
      .toBe('Backend implementation');
    expect(fixture.nativeElement.querySelector('#backend-select').getAttribute('aria-label'))
      .toBe('Select backend implementation');
  });

  it('shows the language and framework for each backend option', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    expect(Array.from(select.options, (option) => [option.value, option.textContent?.trim()])).toEqual([
      ['springboot', 'Java / Spring Boot'],
      ['quarkus', 'Java / Quarkus'],
      ['micronaut', 'Java / Micronaut'],
      ['django', 'Python / Django'],
      ['fast', 'Python / FastAPI'],
      ['aspnet', 'C# / ASP.NET Core'],
      ['nestjs', 'Node.js / NestJS'],
    ]);
  });

  it('selects a backend from the header and starts a refresh', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    select.value = 'quarkus';
    select.dispatchEvent(new Event('change'));

    expect(productServiceMock.selectBackend).toHaveBeenCalledWith('quarkus');
  });

  it('selects the Micronaut backend from the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    select.value = 'micronaut';
    select.dispatchEvent(new Event('change'));

    expect(productServiceMock.selectBackend).toHaveBeenCalledWith('micronaut');
  });

  it('selects the Django backend from the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    select.value = 'django';
    select.dispatchEvent(new Event('change'));

    expect(productServiceMock.selectBackend).toHaveBeenCalledWith('django');
  });

  it('selects the FastAPI backend from the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    select.value = 'fast';
    select.dispatchEvent(new Event('change'));

    expect(productServiceMock.selectBackend).toHaveBeenCalledWith('fast');
  });

  it('selects the ASP.NET Core backend from the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    select.value = 'aspnet';
    select.dispatchEvent(new Event('change'));

    expect(productServiceMock.selectBackend).toHaveBeenCalledWith('aspnet');
  });

  it('selects the NestJS backend from the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#backend-select');
    select.value = 'nestjs';
    select.dispatchEvent(new Event('change'));

    expect(productServiceMock.selectBackend).toHaveBeenCalledWith('nestjs');
  });

  it('refreshes products from the header button', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.ee-header__refresh');
    button.click();

    expect(productServiceMock.refresh).toHaveBeenCalled();
  });

  it('shows the selected backend result in the header status', () => {
    const fixture = TestBed.createComponent(App);
    productServiceMock.products.set([MOCK_PRODUCT]);
    productServiceMock.backend.set('quarkus');
    productServiceMock.backendLabel.set('Quarkus');
    fixture.detectChanges();

    const status: HTMLElement = fixture.nativeElement.querySelector('.ee-header__status');
    expect(status.textContent).toContain('1 product from Quarkus');
  });

  it('includes the cart component in the application shell', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-cart')).not.toBeNull();
  });

  it('links to the API Explorer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.ee-header__explorer');
    expect(link.getAttribute('href')).toBe('/api-explorer/');
  });

  it('includes the router outlet for page navigation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });
});
