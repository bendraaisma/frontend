import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import {
  AiAssistantService,
  AiAvailability,
  AiChatResponse,
} from '../../core/services/ai-assistant-service';
import { ProductApiBackend, ProductBackendSelection, ProductService } from '../../core/services/product-service';
import { ProductAssistantComponent } from './product-assistant-component';

const ONLINE: AiAvailability = { available: true, status: 'ONLINE', message: null };
const PRODUCT_RESPONSE: AiChatResponse = {
  message: { role: 'assistant', content: 'Here is a match.' },
  products: [
    {
      id: 12,
      title: 'Catalog laptop',
      price: 499,
      description: 'A real catalog product.',
      category: 'electronics',
      image: 'laptop.png',
    },
  ],
};

describe('ProductAssistantComponent', () => {
  let fixture: ComponentFixture<ProductAssistantComponent>;
  let component: ProductAssistantComponent;
  let response: Subject<AiChatResponse>;
  let service: { getStatus: ReturnType<typeof vi.fn>; chat: ReturnType<typeof vi.fn> };
  let productService: {
    backendSelection: ReturnType<typeof signal<ProductBackendSelection>>;
    selectBackend: (backend: ProductApiBackend) => void;
  };

  async function createComponent(status: AiAvailability = ONLINE): Promise<void> {
    response = new Subject<AiChatResponse>();
    service = {
      getStatus: vi.fn(() => of(status)),
      chat: vi.fn(() => response),
    };
    const backendSelection = signal<ProductBackendSelection>({ backend: 'springboot' });
    productService = {
      backendSelection,
      selectBackend: vi.fn((backend: ProductApiBackend) => backendSelection.set({ backend })),
    };
    await TestBed.configureTestingModule({
      imports: [ProductAssistantComponent],
      providers: [
        provideRouter([]),
        { provide: AiAssistantService, useValue: service },
        { provide: ProductService, useValue: productService },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ProductAssistantComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  }

  afterEach(() => {
    fixture?.destroy();
    fixture?.nativeElement.remove();
  });

  it('opens and closes the assistant with a welcome message and suggested prompts', async () => {
    await createComponent();
    const launcher: HTMLButtonElement = fixture.nativeElement.querySelector('.assistant-launcher');
    launcher.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Product Assistant');
    expect(fixture.nativeElement.textContent).toContain(
      "Hi! I'm your Product Assistant. I can help you discover products",
    );
    expect(fixture.nativeElement.textContent).toContain('Find the cheapest products.');

    (fixture.nativeElement.querySelector('.assistant-header__close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.assistant-panel')).toBeNull();
  });

  it('submits a message, shows loading state, and renders actual returned product details', async () => {
    await createComponent();
    component.toggle();
    component.draft.set('Find a laptop under 500.');
    component.send();
    fixture.detectChanges();

    expect(service.chat).toHaveBeenCalledWith('springboot', [
      { role: 'user', content: 'Find a laptop under 500.' },
    ]);
    expect(component.isSending()).toBe(true);
    expect(fixture.nativeElement.querySelector('.assistant-typing')).not.toBeNull();

    response.next(PRODUCT_RESPONSE);
    fixture.detectChanges();

    expect(component.isSending()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Here is a match.');
    expect(fixture.nativeElement.textContent).toContain('Catalog laptop');
    expect(
      (fixture.nativeElement.querySelector('.assistant-product__footer a') as HTMLAnchorElement)
        .getAttribute('href'),
    ).toBe('/products/12');
  });

  it('blocks submission while rate limited', async () => {
    await createComponent({
      available: false,
      status: 'RATE_LIMITED',
      message: 'Our AI assistant is temporarily busy.',
    });
    component.toggle();
    fixture.detectChanges();
    component.draft.set('Find a laptop.');
    component.send();

    expect(service.chat).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Temporarily busy');
  });

  it('renders chat messages without leading whitespace while preserving internal formatting', async () => {
    await createComponent();
    component.toggle();
    component.draft.set('  Find a laptop.  ');
    component.send();
    response.next({
      message: { role: 'assistant', content: "  I'm ready.\n  Here are the details." },
      products: [],
    });
    fixture.detectChanges();

    const bubbles: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll(
      '.assistant-turn .assistant-message',
    );
    expect(bubbles[0].firstChild?.textContent).toBe('Find a laptop.');
    expect(bubbles[1].firstChild?.textContent).toBe("I'm ready.\n  Here are the details.");
    expect(bubbles[1].querySelector('time')?.textContent?.trim()).toBe(
      bubbles[1].querySelector('time')?.textContent,
    );
  });

  it('shows the status message in the conversation without adding it to the chat history', async () => {
    await createComponent({
      available: false,
      status: 'PROVIDER_UNAVAILABLE',
      message: ' Our AI assistant is temporarily unavailable. ',
    });
    component.toggle();
    fixture.detectChanges();

    const status: HTMLElement = fixture.nativeElement.querySelector('.assistant-status');
    const message: HTMLElement = fixture.nativeElement.querySelector('.assistant-conversation .assistant-availability-message');
    expect(status.textContent).toContain('Offline');
    expect(status.textContent).not.toContain('temporarily unavailable');
    expect(message.textContent).toBe('Our AI assistant is temporarily unavailable.');
    expect(message.dataset['status']).toBe('PROVIDER_UNAVAILABLE');
    expect(component.messages()).toEqual([]);

    service.getStatus.mockReturnValue(of(ONLINE));
    productService.selectBackend('quarkus');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.assistant-availability-message')).toBeNull();
  });

  it('shows a server error when product search fails', async () => {
    await createComponent();
    component.toggle();
    component.draft.set('Find a laptop.');
    component.send();

    response.error(new HttpErrorResponse({ status: 500 }));
    fixture.detectChanges();

    expect(component.isSending()).toBe(false);
    expect(fixture.nativeElement.querySelector('.assistant-error').textContent)
      .toContain('The AI assistant encountered an error. Please try again.');
  });

  it('hides the launcher when the assistant is disabled', async () => {
    await createComponent({ available: false, status: 'DISABLED', message: null });
    expect(fixture.nativeElement.querySelector('.assistant-launcher')).toBeNull();
  });

  it('cancels a pending message when starting a new conversation', async () => {
    await createComponent();
    component.draft.set('Find a laptop.');
    component.send();
    component.startNewConversation();
    response.next(PRODUCT_RESPONSE);

    expect(response.observed).toBe(false);
    expect(component.messages()).toEqual([]);
    expect(component.isSending()).toBe(false);
  });

  it('marks a newly selected backend offline and cancels its predecessor’s pending message', async () => {
    await createComponent();
    service.getStatus.mockImplementation(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    component.draft.set('Find a laptop.');
    component.send();
    productService.selectBackend('quarkus');

    expect(component.availability().available).toBe(false);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    response.next(PRODUCT_RESPONSE);

    expect(service.getStatus).toHaveBeenLastCalledWith('quarkus');
    expect(component.statusLabel()).toBe('Offline');
    expect(component.isSending()).toBe(false);
    expect(component.messages().map((message) => message.content)).toEqual(['Find a laptop.']);
    expect(component.error()).toContain('backend changed');
  });

  it('keeps returned products associated with their original backend', async () => {
    await createComponent();
    component.toggle();
    component.draft.set('Find a laptop.');
    component.send();
    response.next(PRODUCT_RESPONSE);
    productService.selectBackend('quarkus');
    fixture.detectChanges();

    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.assistant-product__footer a');
    expect(link.textContent).toContain('Spring Boot');
    expect(link.getAttribute('href')).toBe('/products/12');
    component.openProduct(component.messages()[1].backend);
    expect(productService.selectBackend).toHaveBeenLastCalledWith('springboot');
    expect(component.messages()).toHaveLength(2);
  });

  it('lets a slow status request finish instead of canceling it on the next poll', async () => {
    await createComponent();
    vi.useFakeTimers();
    try {
      const pending = new Subject<AiAvailability>();
      service.getStatus.mockClear();
      service.getStatus.mockReturnValue(pending);
      productService.selectBackend('quarkus');
      fixture.detectChanges();
      vi.advanceTimersByTime(0);
      vi.advanceTimersByTime(30_000);

      expect(service.getStatus).toHaveBeenCalledTimes(1);
      expect(pending.observed).toBe(true);
      pending.next(ONLINE);
      expect(component.availability().available).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks a previously online backend offline when its status request times out', async () => {
    await createComponent();
    vi.useFakeTimers();
    try {
      const pending = new Subject<AiAvailability>();
      service.getStatus.mockReturnValueOnce(of(ONLINE)).mockReturnValueOnce(pending)
        .mockReturnValue(new Subject<AiAvailability>());
      productService.selectBackend('quarkus');
      fixture.detectChanges();
      vi.advanceTimersByTime(0);
      expect(component.availability().available).toBe(true);

      vi.advanceTimersByTime(90_000);
      expect(component.statusLabel()).toBe('Offline');
      expect(pending.observed).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores a previous backend’s status and clears cached status when switching back', async () => {
    await createComponent();
    vi.useFakeTimers();
    try {
      const pending = new Subject<AiAvailability>();
      service.getStatus.mockReturnValue(pending);
      productService.selectBackend('quarkus');
      fixture.detectChanges();
      vi.advanceTimersByTime(0);

      productService.selectBackend('springboot');
      expect(component.availability().available).toBe(false);
      fixture.detectChanges();
      expect(pending.observed).toBe(false);
      pending.next(ONLINE);
      expect(component.availability().available).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not reuse status or a pending chat after switching away and back immediately', async () => {
    await createComponent();
    component.draft.set('Find a laptop.');
    component.send();
    productService.selectBackend('quarkus');
    productService.selectBackend('springboot');

    expect(component.availability().available).toBe(false);
    response.next(PRODUCT_RESPONSE);
    expect(component.messages().map((message) => message.content)).toEqual(['Find a laptop.']);
    expect(component.error()).toContain('backend changed');
    expect(component.isSending()).toBe(false);
  });

  it('focuses the input, closes on Escape, and restores launcher focus', async () => {
    await createComponent();
    document.body.appendChild(fixture.nativeElement);
    const launcher: HTMLButtonElement = fixture.nativeElement.querySelector('.assistant-launcher');
    launcher.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const input: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    expect(document.activeElement).toBe(input);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await Promise.resolve();
    expect(component.isOpen()).toBe(false);
    expect(document.activeElement).toBe(launcher);
  });

  it('focuses the close button when the assistant is offline', async () => {
    await createComponent({ available: false, status: 'PROVIDER_UNAVAILABLE', message: null });
    document.body.appendChild(fixture.nativeElement);
    (fixture.nativeElement.querySelector('.assistant-launcher') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('.assistant-header__close'));
  });
});
