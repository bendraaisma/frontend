import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { CartService } from '../../../core/services/cart-service';
import { Product } from '../../../models/product.model';
import { CartComponent } from './cart-component';

const PRODUCT_A: Product = {
  id: 1,
  title: 'Widget A',
  price: 10,
  description: 'A widget.',
  category: 'widgets',
  image: 'https://example.com/a.jpg',
  rating: { rate: 4, count: 10 },
};

const PRODUCT_B: Product = {
  id: 2,
  title: 'Widget B',
  price: 5,
  description: 'Another widget.',
  category: 'gadgets',
  image: 'https://example.com/b.jpg',
  rating: { rate: 3, count: 5 },
};

describe('CartComponent', () => {
  let component: CartComponent;
  let fixture: ComponentFixture<CartComponent>;
  let cartService: CartService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CartComponent],
    }).compileComponents();

    cartService = TestBed.inject(CartService);
    fixture = TestBed.createComponent(CartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    Object.defineProperty(dialog, 'showModal', {
      value: () => dialog.setAttribute('open', ''),
    });
    Object.defineProperty(dialog, 'close', {
      value: () => dialog.removeAttribute('open'),
    });
  });

  afterEach(() => localStorage.clear());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('isVisible', () => {
    it('is false by default', () => {
      expect(component.isVisible()).toBe(false);
    });
  });

  describe('toggleVisibility()', () => {
    it('opens the cart drawer', () => {
      component.toggleVisibility();
      expect(component.isVisible()).toBe(true);
    });

    it('closes the drawer when called a second time', () => {
      component.toggleVisibility();
      component.toggleVisibility();
      expect(component.isVisible()).toBe(false);
    });

    it('is triggered by clicking the toggle button', () => {
      const toggle: HTMLButtonElement = fixture.debugElement.query(
        By.css('.cart-toggle'),
      ).nativeElement;
      toggle.click();
      expect(component.isVisible()).toBe(true);
    });
  });

  describe('lineTotal()', () => {
    it('returns price multiplied by quantity', () => {
      expect(component.lineTotal(9.99, 3)).toBeCloseTo(29.97, 2);
    });

    it('returns 0 when quantity is 0', () => {
      expect(component.lineTotal(9.99, 0)).toBe(0);
    });

    it('returns the price itself when quantity is 1', () => {
      expect(component.lineTotal(14.5, 1)).toBeCloseTo(14.5, 2);
    });
  });

  describe('quantity controls — delegation to CartService', () => {
    it('increment() calls CartService.increment with the item id', () => {
      const spy = vi.spyOn(cartService, 'increment');
      component.increment(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledWith(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledOnce();
    });

    it('decrement() calls CartService.decrement with the item id', () => {
      const spy = vi.spyOn(cartService, 'decrement');
      component.decrement(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledWith(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledOnce();
    });

    it('remove() calls CartService.remove with the item id', () => {
      const spy = vi.spyOn(cartService, 'remove');
      component.remove(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledWith(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledOnce();
    });

    it('undoLastRemoval() calls CartService.undoLastRemoval', () => {
      const spy = vi.spyOn(cartService, 'undoLastRemoval');
      component.undoLastRemoval();
      expect(spy).toHaveBeenCalledOnce();
    });
  });

  describe('cart panel rendering', () => {
    it('shows the "Your cart is empty." message when there are no items', () => {
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Your cart is empty.');
    });

    it('shows zero items when the cart is empty', () => {
      expect(fixture.debugElement.query(By.css('.badge')).nativeElement.textContent.trim()).toBe(
        '0',
      );
    });

    it('renders a row for each item in the cart', () => {
      cartService.add(PRODUCT_A);
      cartService.add(PRODUCT_B);
      fixture.detectChanges();
      expect(fixture.debugElement.queryAll(By.css('.item')).length).toBe(2);
    });

    it('displays the item title', () => {
      cartService.add(PRODUCT_A);
      fixture.detectChanges();
      const title: HTMLElement = fixture.debugElement.query(By.css('.item-title')).nativeElement;
      expect(title.textContent).toContain(PRODUCT_A.title);
    });

    it('displays the item line total as formatted currency', () => {
      cartService.add(PRODUCT_A); // 10.00 × 1 = $10.00
      fixture.detectChanges();
      const price: HTMLElement = fixture.debugElement.query(By.css('.item-price')).nativeElement;
      expect(price.textContent).toContain('$10.00');
    });

    it('displays the cart total', () => {
      cartService.add(PRODUCT_A); // $10.00
      cartService.add(PRODUCT_B); // $5.00  => total $15.00
      fixture.detectChanges();
      const total: HTMLElement = fixture.debugElement.query(By.css('.total')).nativeElement;
      expect(total.textContent).toContain('$15.00');
    });

    it('shows the badge with the number of distinct items', () => {
      cartService.add(PRODUCT_A);
      cartService.add(PRODUCT_B);
      fixture.detectChanges();
      const badge: HTMLElement = fixture.debugElement.query(By.css('.badge')).nativeElement;
      expect(badge.textContent?.trim()).toBe('2');
    });

    it('keeps the drawer closed initially', () => {
      const panel: HTMLDialogElement = fixture.nativeElement.querySelector('.cart');
      expect(panel.open).toBe(false);
    });

    it('opens the drawer when selected', () => {
      component.toggleVisibility();
      const panel: HTMLDialogElement = fixture.nativeElement.querySelector('.cart');
      expect(panel.open).toBe(true);
    });

    it('shows an inline undo notice after removing an item', () => {
      cartService.add(PRODUCT_A);
      cartService.remove(PRODUCT_A.id);

      fixture.detectChanges();

      const notice: HTMLElement = fixture.debugElement.query(By.css('.undo-notice')).nativeElement;
      expect(notice.textContent).toContain(`${PRODUCT_A.title} removed from cart.`);
      expect(notice.textContent).toContain('Undo');
    });

    it('hides the undo notice after the next cart change', () => {
      cartService.add(PRODUCT_A);
      cartService.add(PRODUCT_B);
      cartService.remove(PRODUCT_A.id);
      cartService.increment(PRODUCT_B.id);

      fixture.detectChanges();

      expect(fixture.debugElement.query(By.css('.undo-notice'))).toBeNull();
    });

    it('restores the most recently removed item when Undo is clicked', () => {
      cartService.add(PRODUCT_A);
      cartService.increment(PRODUCT_A.id);
      cartService.remove(PRODUCT_A.id);

      fixture.detectChanges();

      const undoButton: HTMLButtonElement = fixture.debugElement.query(
        By.css('.undo-button'),
      ).nativeElement;
      undoButton.click();
      fixture.detectChanges();

      expect(cartService.items()).toEqual([{ ...PRODUCT_A, quantity: 2 }]);
      expect(fixture.debugElement.query(By.css('.undo-notice'))).toBeNull();

      const badge: HTMLElement = fixture.debugElement.query(By.css('.badge')).nativeElement;
      const total: HTMLElement = fixture.debugElement.query(By.css('.total')).nativeElement;
      expect(badge.textContent?.trim()).toBe('2');
      expect(total.textContent).toContain('$20.00');
    });
  });

  describe('increment / decrement buttons in the DOM', () => {
    beforeEach(() => {
      cartService.add(PRODUCT_A);
      fixture.detectChanges();
    });

    it('clicking the increment button calls CartService.increment', () => {
      const spy = vi.spyOn(cartService, 'increment');
      const incrementBtn = fixture.debugElement.query(
        By.css('[aria-label="Increase Widget A quantity"]'),
      );
      incrementBtn.triggerEventHandler('click', null);
      expect(spy).toHaveBeenCalledWith(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledOnce();
    });

    it('clicking the remove button calls CartService.remove', () => {
      const spy = vi.spyOn(cartService, 'remove');
      const removeBtn = fixture.debugElement.query(By.css('.item-remove'));
      removeBtn.triggerEventHandler('click', null);
      expect(spy).toHaveBeenCalledWith(PRODUCT_A.id);
      expect(spy).toHaveBeenCalledOnce();
    });
  });
});
