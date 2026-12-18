const backends = new Set(['springboot', 'quarkus', 'micronaut', 'django', 'fast', 'aspnet', 'nestjs']);

export function routeApiRequest(request, backend, origin) {
  if (!backends.has(backend)) throw new Error('Unknown backend.');
  const url = new URL(request.url, origin);
  if (url.origin !== origin || !url.pathname.startsWith('/api/')) {
    throw new Error('The API request is outside the showcase API.');
  }
  url.pathname = `/api/${backend}${url.pathname.slice(4)}`;
  request.url = url.href;
  return request;
}

if (typeof document !== 'undefined') {
  const selector = document.querySelector('#backend');
  const status = document.querySelector('#status');
  const container = document.querySelector('#swagger-ui');
  let generation = 0;
  let activeBackend;
  let activeRequests;
  let ui;

  async function showBackend() {
    const backend = selector.value;
    const current = ++generation;
    activeBackend = undefined;
    activeRequests?.abort();
    activeRequests = new AbortController();
    status.textContent = 'Loading API documentation...';
    container.hidden = true;
    try {
      const response = await fetch(`/api-explorer-spec/${backend}`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const spec = await response.json();
      if (current !== generation) return;
      spec.servers = [{ url: window.location.origin }];
      activeBackend = backend;
      if (ui) {
        // Swagger UI's schema component caches its first instance; update that instance instead.
        ui.specSelectors.operations().forEach((operation) => {
          const path = operation.get('path');
          const method = operation.get('method');
          ui.specActions.clearRequest(path, method);
          ui.specActions.clearResponse(path, method);
        });
        ui.specActions.updateSpec(JSON.stringify(spec));
      } else {
        ui = SwaggerUIBundle({
          spec,
          dom_id: '#swagger-ui',
          requestInterceptor: (request) => {
            routeApiRequest(request, activeBackend, window.location.origin);
            request.signal = activeRequests.signal;
            return request;
          },
          plugins: [() => ({
            wrapComponents: {
              // Remount operations so an aborted request cannot leave a loading state behind.
              operations: (Original, system) => (props) =>
                system.React.createElement(Original, { ...props, key: generation }),
            },
            statePlugins: {
              spec: {
                wrapActions: {
                  setResponse: (original) => (path, method, response) => {
                    if (response.error && response.err?.name === 'AbortError') return;
                    return original(path, method, response);
                  },
                },
              },
            },
          })],
        });
      }
      container.hidden = false;
      status.textContent = '';
    } catch (error) {
      if (current !== generation) return;
      status.textContent = `Unable to load ${selector.selectedOptions[0].textContent} documentation: ${error.message}`;
    }
  }

  selector.addEventListener('change', showBackend);
  void showBackend();
}
