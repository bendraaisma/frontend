import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { routeApiRequest } from '../public/api-explorer/explorer.mjs';

test('routes catalogue and extension requests to the selected backend', () => {
  for (const backend of ['springboot', 'quarkus', 'micronaut', 'django', 'fast', 'aspnet', 'nestjs']) {
    assert.equal(
      routeApiRequest({ url: 'https://showcase.test/api/products?limit=1' }, backend, 'https://showcase.test').url,
      `https://showcase.test/api/${backend}/products?limit=1`,
    );
  }
  assert.equal(
    routeApiRequest({ url: 'https://showcase.test/api/ai/chat' }, 'springboot', 'https://showcase.test').url,
    'https://showcase.test/api/springboot/ai/chat',
  );
});

test('rejects unknown backends and requests outside the same-origin API', () => {
  assert.throws(() => routeApiRequest({ url: '/api/products' }, '../other', 'https://showcase.test'));
  assert.throws(() => routeApiRequest({ url: 'https://other.test/api/products' }, 'django', 'https://showcase.test'));
  assert.throws(() => routeApiRequest({ url: '/admin' }, 'django', 'https://showcase.test'));
});

test('switches documents in one Swagger instance and ignores stale loads', async () => {
  const dom = new JSDOM(`
    <select id="backend">
      <option value="springboot">Spring Boot</option>
      <option value="django">Django</option>
      <option value="quarkus">Quarkus</option>
      <option value="fast">FastAPI</option>
    </select>
    <p id="status"></p><div id="swagger-ui"></div>
  `, { url: 'https://showcase.test/api-explorer/' });
  const original = {
    document: globalThis.document,
    window: globalThis.window,
    fetch: globalThis.fetch,
    SwaggerUIBundle: globalThis.SwaggerUIBundle,
  };
  const specs = {
    springboot: { components: { schemas: { AiConversation: {}, Product: {} } } },
    django: { components: { schemas: { Product: {}, Rating: {} } } },
    quarkus: { components: { schemas: { QuarkusProduct: {} } } },
  };
  let resolveQuarkus;
  let createCount = 0;
  let interceptor;
  let setResponse;
  let renderOperations;
  const cleared = [];
  const container = dom.window.document.querySelector('#swagger-ui');
  const render = (spec) => {
    container.textContent = Object.keys(spec.components.schemas).join(',');
  };

  try {
    globalThis.document = dom.window.document;
    globalThis.window = dom.window;
    globalThis.fetch = async (url) => {
      const backend = url.split('/').pop();
      if (backend === 'fast') return { ok: false, status: 503 };
      if (backend === 'quarkus') {
        return new Promise((resolve) => { resolveQuarkus = () => resolve({ ok: true, json: async () => specs.quarkus }); });
      }
      return { ok: true, json: async () => specs[backend] };
    };
    globalThis.SwaggerUIBundle = ({ spec, requestInterceptor, plugins }) => {
      createCount++;
      interceptor = requestInterceptor;
      const plugin = plugins[0]();
      setResponse = plugin.statePlugins.spec.wrapActions.setResponse((...args) => args);
      renderOperations = plugin.wrapComponents.operations('operations', {
        React: { createElement: (component, props) => ({ component, props }) },
      });
      render(spec);
      return {
        specSelectors: { operations: () => [{ get: (name) => ({ path: '/api/products', method: 'get' })[name] }] },
        specActions: {
          clearRequest: (path, method) => cleared.push(['request', path, method]),
          clearResponse: (path, method) => cleared.push(['response', path, method]),
          updateSpec: (json) => render(JSON.parse(json)),
        },
      };
    };

    await import('../public/api-explorer/explorer.mjs?switch-test');
    await new Promise(setImmediate);
    assert.equal(container.textContent, 'AiConversation,Product');
    const springRequest = interceptor({ url: '/api/products' });
    assert.equal(springRequest.url, 'https://showcase.test/api/springboot/products');
    const springOperations = renderOperations({});

    const selector = dom.window.document.querySelector('#backend');
    const select = (backend) => {
      selector.value = backend;
      selector.dispatchEvent(new dom.window.Event('change'));
    };
    select('django');
    await new Promise(setImmediate);
    assert.equal(springRequest.signal.aborted, true);
    assert.notEqual(renderOperations({}).props.key, springOperations.props.key);
    assert.equal(createCount, 1);
    assert.equal(container.textContent, 'Product,Rating');
    assert.equal(interceptor({ url: '/api/products' }).url, 'https://showcase.test/api/django/products');
    assert.deepEqual(cleared, [['request', '/api/products', 'get'], ['response', '/api/products', 'get']]);
    assert.equal(setResponse('/api/products', 'get', { error: true, err: { name: 'AbortError' } }), undefined);
    assert.deepEqual(setResponse('/api/products', 'get', { status: 500 }), ['/api/products', 'get', { status: 500 }]);

    select('fast');
    await new Promise(setImmediate);
    assert.equal(container.hidden, true);
    assert.match(dom.window.document.querySelector('#status').textContent, /FastAPI.*HTTP 503/);

    select('quarkus');
    select('springboot');
    await new Promise(setImmediate);
    resolveQuarkus();
    await new Promise(setImmediate);
    assert.equal(container.hidden, false);
    assert.equal(container.textContent, 'AiConversation,Product');
    assert.equal(interceptor({ url: '/api/products' }).url, 'https://showcase.test/api/springboot/products');
    assert.equal(createCount, 1);
  } finally {
    Object.assign(globalThis, original);
    dom.window.close();
  }
});
