import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { CartService } from '../../../core/services/cart-service';
import { Product } from '../../../models/product.model';
import { ProductCardComponent } from './product-card-component';

const MOCK_PRODUCT: Product = {
  id: 42,
  title: 'Fjord Sport Watch',
  price: 149.99,
  description: 'A durable sport watch built for the outdoors.',
  category: 'electronics',
  image: 'https://example.com/watch.jpg',
  rating: { rate: 4.5, count: 80 },
};

describe('ProductCardComponent', () => {
  let component: ProductCardComponent;
  let fixture: ComponentFixture<ProductCardComponent>;
  let cartService: CartService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ProductCardComponent],
    }).compileComponents();

    cartService = TestBed.inject(CartService);
    fixture = TestBed.createComponent(ProductCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('product', MOCK_PRODUCT);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => localStorage.clear());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('initial signal state', () => {
    it('isClamped is false before any layout calculation', () => {
      expect(component.isClamped()).toBe(false);
    });

    it('isExpanded is false by default', () => {
      expect(component.isExpanded()).toBe(false);
    });
  });

  describe('DOM rendering', () => {
    it('renders the product title in the h3 element', () => {
      const h3: HTMLElement = fixture.debugElement.query(By.css('h3')).nativeElement;
      expect(h3.textContent).toContain(MOCK_PRODUCT.title);
    });

    it('renders the product image with the correct src and alt attributes', () => {
      const img: HTMLImageElement = fixture.debugElement.query(By.css('img')).nativeElement;
      expect(img.src).toBe(MOCK_PRODUCT.image);
      expect(img.alt).toBe(MOCK_PRODUCT.title);
    });

    it('renders the price formatted as USD currency', () => {
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('$149.99');
    });

    it('renders the description text', () => {
      const desc: HTMLElement = fixture.debugElement.query(By.css('.description')).nativeElement;
      expect(desc.textContent).toContain(MOCK_PRODUCT.description);
    });

    it('renders the vote count', () => {
      const count: HTMLElement = fixture.debugElement.query(By.css('.vote-count')).nativeElement;
      expect(count.textContent).toContain(`(${MOCK_PRODUCT.rating.count})`);
    });

    it('renders 5 star elements', () => {
      const starEls = fixture.debugElement.queryAll(By.css('.star'));
      expect(starEls.length).toBe(5);
    });
  });

  describe('stars()', () => {
    it('returns 5 full stars for a rating of 5', () => {
      expect(component.stars(5)).toEqual(['full', 'full', 'full', 'full', 'full']);
    });

    it('returns all empty stars for a rating of 0', () => {
      expect(component.stars(0)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty']);
    });

    it('returns a half star at the correct position', () => {
      expect(component.stars(2.5)).toEqual(['full', 'full', 'half', 'empty', 'empty']);
    });

    it('rounds correctly — 3.7 gives 3 full and 1 half', () => {
      const result = component.stars(3.7);
      expect(result[0]).toBe('full');
      expect(result[1]).toBe('full');
      expect(result[2]).toBe('full');
      expect(result[3]).toBe('half');
      expect(result[4]).toBe('empty');
    });
  });

  describe('addToCart()', () => {
    it('calls CartService.add with the current product', () => {
      const spy = vi.spyOn(cartService, 'add');
      component.addToCart();
      expect(spy).toHaveBeenCalledWith(MOCK_PRODUCT);
      expect(spy).toHaveBeenCalledOnce();
    });

    it('is triggered when the "Add to Cart" button is clicked', () => {
      const spy = vi.spyOn(cartService, 'add');
      const btn = fixture.debugElement.query(By.css('.footer button'));
      btn.triggerEventHandler('click', null);
      expect(spy).toHaveBeenCalledWith(MOCK_PRODUCT);
      expect(spy).toHaveBeenCalledOnce();
    });
  });

  describe('toggleDescription()', () => {
    it('sets isExpanded to true when called from the collapsed state', () => {
      component.toggleDescription();
      expect(component.isExpanded()).toBe(true);
    });

    it('sets isExpanded back to false when called again', () => {
      component.toggleDescription();
      component.toggleDescription();
      expect(component.isExpanded()).toBe(false);
    });
  });

  describe('show more / show less toggle button', () => {
    it('is not rendered when isClamped is false and the card is collapsed', () => {
      expect(fixture.debugElement.query(By.css('button.toggle'))).toBeNull();
    });

    it('is rendered and shows "Show more" when isClamped is true', () => {
      component.isClamped.set(true);
      fixture.detectChanges();
      const toggle: HTMLButtonElement = fixture.debugElement.query(
        By.css('button.toggle'),
      ).nativeElement;
      expect(toggle.textContent?.trim()).toBe('Show more');
    });

    it('shows "Show less" when the card is expanded', () => {
      component.isExpanded.set(true);
      fixture.detectChanges();
      const toggle: HTMLButtonElement = fixture.debugElement.query(
        By.css('button.toggle'),
      ).nativeElement;
      expect(toggle.textContent?.trim()).toBe('Show less');
    });

    it('is rendered when isExpanded is true regardless of isClamped', () => {
      component.isClamped.set(false);
      component.isExpanded.set(true);
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('button.toggle'))).not.toBeNull();
    });

    it('calls toggleDescription() when clicked', () => {
      component.isClamped.set(true);
      fixture.detectChanges();
      const spy = vi.spyOn(component, 'toggleDescription');
      fixture.debugElement.query(By.css('button.toggle')).triggerEventHandler('click', null);
      expect(spy).toHaveBeenCalled();
    });
  });
});
