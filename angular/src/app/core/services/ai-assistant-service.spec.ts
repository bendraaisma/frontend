import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { environment as developmentEnvironment } from '../../../environments/environment.development';
import { AiAssistantService } from './ai-assistant-service';
import { PRODUCT_API_BACKENDS } from './product-service';

describe('AiAssistantService', () => {
  let service: AiAssistantService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AiAssistantService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests status and chat from the chosen backend', () => {
    service.getStatus('quarkus').subscribe((status) => expect(status.status).toBe('ONLINE'));
    http.expectOne('/api/quarkus/ai/status').flush({ available: true, status: 'ONLINE', message: null });

    const messages = [{ role: 'user' as const, content: 'Find a laptop' }];
    service.chat('nestjs', messages).subscribe();
    const request = http.expectOne('/api/nestjs/ai/chat');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ messages });
    request.flush({ message: { role: 'assistant', content: 'Hello' }, products: [] });
  });

  it.each(PRODUCT_API_BACKENDS)('uses the public AI paths for $label', ({ value }) => {
    expect(environment.aiApi[value]).toBe(`/api/${value}/ai`);
    expect(developmentEnvironment.aiApi[value]).toBe(`/api/${value}/ai`);
    service.getStatus(value).subscribe();
    http.expectOne(`/api/${value}/ai/status`).flush({ available: true, status: 'ONLINE', message: null });
    service.chat(value, [{ role: 'user', content: 'Find a product' }]).subscribe();
    http.expectOne(`/api/${value}/ai/chat`).flush({ message: { role: 'assistant', content: 'Hello' }, products: [] });
  });

  it('uses the configured AI base for the selected backend', () => {
    const original = environment.aiApi.quarkus;
    environment.aiApi.quarkus = '/custom/assistant';
    try {
      service.getStatus('quarkus').subscribe();
      const statusRequest = http.expectOne('/custom/assistant/status');
      expect(statusRequest.request.method).toBe('GET');
      statusRequest.flush({ available: true, status: 'ONLINE', message: null });
      service.chat('quarkus', []).subscribe();
      const chatRequest = http.expectOne('/custom/assistant/chat');
      expect(chatRequest.request.method).toBe('POST');
      chatRequest.flush({ message: { role: 'assistant', content: 'Hello' }, products: [] });
    } finally {
      environment.aiApi.quarkus = original;
    }
  });

  it.each([
    null,
    {},
    { available: true, status: 'UNKNOWN', message: null },
    { available: true, status: 'PROVIDER_UNAVAILABLE', message: null },
    { available: 'yes', status: 'ONLINE', message: null },
  ])('rejects an invalid availability response: %j', (payload) => {
    let failure: unknown;
    service.getStatus('springboot').subscribe({ error: (error: unknown) => failure = error });
    http.expectOne('/api/springboot/ai/status').flush(payload);
    expect(failure).toBeInstanceOf(Error);
  });
});
