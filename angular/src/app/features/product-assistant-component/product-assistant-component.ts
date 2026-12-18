import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender, Component, computed, DestroyRef, ElementRef, effect, inject, Injector, signal, viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, exhaustMap, map, of, Subscription, switchMap, timeout, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AiAssistantService,
  AiAvailability,
  AiAvailabilityStatus,
  AiChatMessage,
  AiCatalogProduct,
} from '../../core/services/ai-assistant-service';
import {
  BACKEND_LABELS, ProductApiBackend, ProductBackendSelection, ProductService,
} from '../../core/services/product-service';

interface ConversationEntry extends AiChatMessage {
  createdAt: Date;
  backend: ProductApiBackend;
  products?: AiCatalogProduct[];
}

const OFFLINE: AiAvailability = {
  available: false,
  status: 'PROVIDER_UNAVAILABLE',
  message: 'Our AI assistant is temporarily unavailable. Please try again later.',
};
const WELCOME_MESSAGE =
  "Hi! I'm your Product Assistant. I can help you discover products, compare options and find the right products for your needs. What are you looking for?";
const SUGGESTED_PROMPTS = [
  'Find the cheapest products.',
  'Recommend something for software development.',
  'Show me products under $500.',
  'Find alternatives to a product.',
];

@Component({
  selector: 'app-product-assistant',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  templateUrl: './product-assistant-component.html',
})
export class ProductAssistantComponent {
  private readonly assistant = inject(AiAssistantService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly conversation = viewChild<ElementRef<HTMLElement>>('conversation');
  private readonly launcher = viewChild<ElementRef<HTMLButtonElement>>('launcher');
  private readonly input = viewChild<ElementRef<HTMLTextAreaElement>>('input');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly status = signal<{ selection: ProductBackendSelection; availability: AiAvailability } | null>(null);
  private activeChat?: Subscription;
  private activeChatSelection?: ProductBackendSelection;

  readonly availability = computed(() => {
    const status = this.status();
    return status?.selection === this.productService.backendSelection() ? status.availability : OFFLINE;
  });
  readonly isOpen = signal(false);
  readonly isSending = signal(false);
  readonly messages = signal<ConversationEntry[]>([]);
  readonly error = signal('');
  readonly draft = signal('');
  readonly welcomeMessage = WELCOME_MESSAGE;
  readonly suggestedPrompts = SUGGESTED_PROMPTS;
  readonly entryPointVisible = computed(() => this.availability().status !== 'DISABLED');
  readonly backendLabels = BACKEND_LABELS;
  readonly statusLabel = () => this.statusText(this.availability().status);
  readonly statusMessage = computed(() => this.availability().message);

  constructor() {
    toObservable(this.productService.backendSelection)
      .pipe(
        switchMap((selection) => {
          this.status.set(null);
          return timer(0, 30_000).pipe(
            exhaustMap(() => this.assistant.getStatus(selection.backend).pipe(
              timeout({ first: 60_000 }),
              catchError(() => of(OFFLINE)),
              map((availability) => ({ selection, availability })),
            )),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ selection, availability }) => {
        if (selection !== this.productService.backendSelection()) {
          return;
        }
        this.status.set({ selection, availability });
        if (availability.status === 'DISABLED') {
          this.isOpen.set(false);
        }
      });

    effect(() => {
      const selection = this.productService.backendSelection();
      if (this.activeChatSelection && this.activeChatSelection !== selection) {
        this.cancelPendingChat();
        this.error.set('The message was canceled because the selected backend changed.');
      }
    });

    effect(() => {
      this.messages();
      this.isSending();
      this.isOpen();
      this.statusMessage();
      queueMicrotask(() => {
        const element = this.conversation()?.nativeElement;
        if (element) {
          element.scrollTop = element.scrollHeight;
        }
      });
    });
  }

  toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else {
      this.isOpen.set(true);
      this.error.set('');
      afterNextRender(() => {
        if (this.isOpen()) {
          (this.isSending() || !this.availability().available
            ? this.closeButton()
            : this.input())?.nativeElement.focus();
        }
      }, { injector: this.injector });
    }
  }

  close(restoreFocus = true): void {
    this.isOpen.set(false);
    if (restoreFocus) {
      queueMicrotask(() => this.launcher()?.nativeElement.focus());
    }
  }

  openProduct(backend: ProductApiBackend): void {
    this.productService.selectBackend(backend);
    this.close(false);
  }

  startNewConversation(): void {
    this.cancelPendingChat();
    this.messages.set([]);
    this.error.set('');
    this.draft.set('');
  }

  private cancelPendingChat(): void {
    this.activeChat?.unsubscribe();
    this.activeChat = undefined;
    this.activeChatSelection = undefined;
    this.isSending.set(false);
  }

  usePrompt(prompt: string): void {
    this.draft.set(prompt);
    this.send();
  }

  send(): void {
    const content = this.draft().trim();
    if (!content || this.isSending() || !this.availability().available) {
      return;
    }
    if (content.length > 2000) {
      this.error.set('Please keep your message under 2,000 characters.');
      return;
    }

    const selection = this.productService.backendSelection();
    const backend = selection.backend;
    const userMessage: ConversationEntry = { role: 'user', content, createdAt: new Date(), backend };
    const history: AiChatMessage[] = [
      ...this.messages().map(({ role, content: messageContent }) => ({
        role,
        content: messageContent,
      })),
      { role: userMessage.role, content: userMessage.content },
    ].slice(-20);
    this.messages.update((messages) => [...messages, userMessage]);
    this.draft.set('');
    this.error.set('');
    this.isSending.set(true);
    this.activeChatSelection = selection;

    this.activeChat = this.assistant.chat(backend, history).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        if (selection !== this.productService.backendSelection()) {
          this.cancelPendingChat();
          this.error.set('The message was canceled because the selected backend changed.');
          return;
        }
        this.messages.update((messages) => [
          ...messages,
          {
            ...response.message,
            createdAt: new Date(),
            backend,
            products: response.products,
          },
        ]);
        this.cancelPendingChat();
      },
      error: (error: unknown) => {
        this.error.set(this.errorMessage(error));
        this.cancelPendingChat();
      },
    });
  }

  onInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  productImage(product: AiCatalogProduct): string {
    const baseUrl = environment.imageBaseUrl.endsWith('/')
      ? environment.imageBaseUrl
      : `${environment.imageBaseUrl}/`;
    return new URL(product.image, new URL(baseUrl, window.location.origin)).toString();
  }

  private statusText(status: AiAvailabilityStatus): string {
    switch (status) {
      case 'ONLINE':
        return 'Online';
      case 'RATE_LIMITED':
        return 'Temporarily busy';
      case 'QUOTA_EXCEEDED':
      case 'PROVIDER_UNAVAILABLE':
        return 'Offline';
      case 'DISABLED':
        return 'Unavailable';
    }
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 503) {
      return 'The AI assistant is temporarily unavailable. Please try again later.';
    }
    if (error instanceof HttpErrorResponse && error.status >= 500) {
      return 'The AI assistant encountered an error. Please try again.';
    }
    return 'I couldn’t send your message. Please check your connection and try again.';
  }
}
