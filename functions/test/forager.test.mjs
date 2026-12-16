import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORAGER_API_BASE_URL,
  ForagerError,
  lookupCompanyByDomain,
  normalizeDomain,
  readForagerConfig,
} from '../src/forager.ts';

// Dummy test credentials only. No real key or account ID is used here.
const TEST_ENV = { FORAGER_ACCOUNT_ID: '123456', FORAGER_API_KEY: 'test-api-key' };
const SAMPLE_COMPANY = {
  id: 42,
  name: 'Example Corp',
  legal_name: 'Example Corp Inc.',
  domain: 'example.com',
  website: 'https://example.com',
  description: 'A public example company record.',
  employees_range: '51-200',
  location: { name: 'Austin, Texas, United States' },
  linkedin_info: { public_profile_url: 'https://www.linkedin.com/company/example-corp' },
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('reads server-side Forager config from env', () => {
  assert.deepEqual(readForagerConfig(TEST_ENV), { accountId: '123456', apiKey: 'test-api-key' });
  assert.throws(() => readForagerConfig({}), (error) => error instanceof ForagerError && error.code === 'not-configured');
  assert.throws(
    () => readForagerConfig({ FORAGER_ACCOUNT_ID: '', FORAGER_API_KEY: 'test-api-key' }),
    (error) => error instanceof ForagerError && error.code === 'not-configured'
  );
  assert.throws(
    () => readForagerConfig({ FORAGER_ACCOUNT_ID: 'not-numeric', FORAGER_API_KEY: 'test-api-key' }),
    (error) => error instanceof ForagerError && error.code === 'not-configured'
  );
});

test('normalizes a company domain', () => {
  assert.equal(normalizeDomain('  https://WWW.Example.com/about '), 'example.com');
  assert.throws(() => normalizeDomain('not a domain'), (error) => error instanceof ForagerError && error.code === 'invalid-input');
});

test('sends the documented request and maps a company response', async () => {
  let captured;
  const mockFetch = async (url, init) => {
    captured = { url, init };
    return jsonResponse({ search_results: [SAMPLE_COMPANY], total_search_results: 1 });
  };

  const company = await lookupCompanyByDomain('https://www.example.com/pricing', {
    env: TEST_ENV,
    fetchImpl: mockFetch,
  });

  assert.equal(captured.url, `${FORAGER_API_BASE_URL}/api/123456/datastorage/organization_search/`);
  assert.equal(captured.init.method, 'POST');
  assert.equal(captured.init.headers['X-API-KEY'], 'test-api-key');
  assert.equal(captured.init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(captured.init.body), { domains: ['example.com'], page: 0 });
  assert.ok(captured.init.signal instanceof AbortSignal);
  assert.deepEqual(company, {
    id: 42,
    name: 'Example Corp',
    legalName: 'Example Corp Inc.',
    domain: 'example.com',
    website: 'https://example.com',
    description: 'A public example company record.',
    employeesRange: '51-200',
    location: 'Austin, Texas, United States',
    linkedinUrl: 'https://www.linkedin.com/company/example-corp',
  });
});

test('returns null when Forager has no matching company', async () => {
  const company = await lookupCompanyByDomain('example.org', {
    env: TEST_ENV,
    fetchImpl: async () => jsonResponse({ search_results: [], total_search_results: 0 }),
  });
  assert.equal(company, null);
});

test('prefers the result whose domain matches exactly', async () => {
  const other = { ...SAMPLE_COMPANY, id: 7, name: 'Other Corp', domain: 'other.com' };
  const company = await lookupCompanyByDomain('example.com', {
    env: TEST_ENV,
    fetchImpl: async () => jsonResponse({ search_results: [other, SAMPLE_COMPANY], total_search_results: 2 }),
  });
  assert.equal(company.id, 42);
});

test('maps auth errors', async () => {
  await assert.rejects(
    lookupCompanyByDomain('example.com', { env: TEST_ENV, fetchImpl: async () => jsonResponse({}, 401) }),
    (error) => error instanceof ForagerError && error.code === 'auth' && error.status === 401
  );
});

test('maps exhausted credits', async () => {
  await assert.rejects(
    lookupCompanyByDomain('example.com', { env: TEST_ENV, fetchImpl: async () => jsonResponse({}, 402) }),
    (error) => error instanceof ForagerError && error.code === 'credits' && error.status === 402
  );
});

test('maps account access errors, rate limits, bad requests and server errors', async () => {
  const cases = [
    [403, 'account'],
    [429, 'rate-limited'],
    [400, 'bad-request'],
    [500, 'server'],
    [503, 'server'],
  ];
  for (const [status, code] of cases) {
    await assert.rejects(
      lookupCompanyByDomain('example.com', { env: TEST_ENV, fetchImpl: async () => jsonResponse({}, status) }),
      (error) => error instanceof ForagerError && error.code === code && error.status === status
    );
  }
});

test('maps network failures', async () => {
  await assert.rejects(
    lookupCompanyByDomain('example.com', {
      env: TEST_ENV,
      fetchImpl: async () => {
        throw new TypeError('fetch failed');
      },
    }),
    (error) => error instanceof ForagerError && error.code === 'network'
  );
});

test('times out a slow request', async () => {
  const hangingFetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const error = new Error('The operation was aborted due to timeout');
        error.name = 'TimeoutError';
        reject(error);
      });
    });

  await assert.rejects(
    lookupCompanyByDomain('example.com', { env: TEST_ENV, fetchImpl: hangingFetch, timeoutMs: 20 }),
    (error) => error instanceof ForagerError && error.code === 'timeout'
  );
});

test('rejects unreadable responses', async () => {
  await assert.rejects(
    lookupCompanyByDomain('example.com', {
      env: TEST_ENV,
      fetchImpl: async () => new Response('not json', { status: 200 }),
    }),
    (error) => error instanceof ForagerError && error.code === 'server'
  );
  await assert.rejects(
    lookupCompanyByDomain('example.com', {
      env: TEST_ENV,
      fetchImpl: async () => jsonResponse({ unexpected: true }),
    }),
    (error) => error instanceof ForagerError && error.code === 'server'
  );
});