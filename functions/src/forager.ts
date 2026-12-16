/**
 * Server-side Forager client for AcadSync Cloud Functions.
 *
 * Configuration is server-side only. Never expose these values to the Angular
 * client or write them to logs:
 * - FORAGER_ACCOUNT_ID: account ID from https://app.forager.ai/profile (numeric).
 * - FORAGER_API_KEY: API key from https://app.forager.ai/keys. It is sent only
 *   in the X-API-KEY header from the server.
 *
 * Local setup: copy functions/.env.example to functions/.env and fill in both
 * values. Firebase Functions loads functions/.env automatically.
 *
 * This module uses the built-in Node.js fetch client and has no dependencies.
 */

export const FORAGER_API_BASE_URL = 'https://api-v2.forager.ai';

const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_DOMAIN_LENGTH = 200;

export type ForagerErrorCode =
  | 'not-configured'
  | 'invalid-input'
  | 'auth'
  | 'account'
  | 'credits'
  | 'rate-limited'
  | 'bad-request'
  | 'timeout'
  | 'network'
  | 'server';

export class ForagerError extends Error {
  readonly code: ForagerErrorCode;
  readonly status: number | undefined;

  constructor(code: ForagerErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'ForagerError';
    this.code = code;
    this.status = status;
  }
}

export interface ForagerConfig {
  accountId: string;
  apiKey: string;
}

/** Public company fields only. No personal contact data is requested or returned. */
export interface ForagerCompany {
  id: number;
  name: string;
  legalName: string | null;
  domain: string | null;
  website: string | null;
  description: string | null;
  employeesRange: string | null;
  location: string | null;
  linkedinUrl: string | null;
}

export interface ForagerLookupOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  env?: Record<string, string | undefined>;
}

/**
 * Read the Forager credentials from server-side environment variables.
 * Throws a ForagerError with code 'not-configured' when either value is missing.
 */
export function readForagerConfig(env: Record<string, string | undefined> = process.env): ForagerConfig {
  const accountId = (env.FORAGER_ACCOUNT_ID ?? '').trim();
  const apiKey = (env.FORAGER_API_KEY ?? '').trim();

  if (!accountId || !apiKey) {
    throw new ForagerError(
      'not-configured',
      'Forager is not configured. Set FORAGER_ACCOUNT_ID and FORAGER_API_KEY on the server.'
    );
  }
  if (!/^\d+$/.test(accountId)) {
    throw new ForagerError('not-configured', 'FORAGER_ACCOUNT_ID must be the numeric account ID from the Forager profile page.');
  }
  return { accountId, apiKey };
}

/** Accept a bare domain, a URL, or a domain with a leading "www." and return a bare lowercase domain. */
export function normalizeDomain(input: string): string {
  let value = input.trim().toLowerCase();
  value = value.replace(/^https?:\/\//, '');
  value = value.split(/[/?#]/)[0] ?? '';
  value = value.replace(/^www\./, '');
  if (!value) {
    throw new ForagerError('invalid-input', 'A company domain is required.');
  }
  if (value.length > MAX_DOMAIN_LENGTH) {
    throw new ForagerError('invalid-input', 'The company domain is too long.');
  }
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(value)) {
    throw new ForagerError('invalid-input', 'Enter a valid company domain, for example "example.com".');
  }
  return value;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function toCompanySummary(raw: unknown): ForagerCompany | null {
  const record = asRecord(raw);
  const id = record['id'];
  const name = asString(record['name']);
  if (typeof id !== 'number' || !name) {
    return null;
  }
  const linkedin = asRecord(record['linkedin_info']);
  return {
    id,
    name,
    legalName: asString(record['legal_name']),
    domain: asString(record['domain']),
    website: asString(record['website']),
    description: asString(record['description']),
    employeesRange: asString(record['employees_range']),
    location: asString(asRecord(record['location'])['name']),
    linkedinUrl: asString(linkedin['public_profile_url']),
  };
}

/**
 * Look up one public company by domain with the Forager organization search
 * endpoint (POST /api/{account_id}/datastorage/organization_search/).
 *
 * One request costs 1 Forager credit. A search that finds no results is free.
 * Returns null when Forager has no record for the domain.
 */
export async function lookupCompanyByDomain(
  domain: string,
  options: ForagerLookupOptions = {}
): Promise<ForagerCompany | null> {
  const config = readForagerConfig(options.env ?? process.env);
  const normalizedDomain = normalizeDomain(domain);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const url = `${FORAGER_API_BASE_URL}/api/${config.accountId}/datastorage/organization_search/`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'X-API-KEY': config.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ domains: [normalizedDomain], page: 0 }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error: unknown) {
    const name = (error as { name?: string } | null)?.name;
    if (name === 'TimeoutError' || name === 'AbortError') {
      throw new ForagerError('timeout', 'Forager did not respond in time.');
    }
    throw new ForagerError('network', 'Could not reach Forager.');
  }

  if (response.status === 401) {
    throw new ForagerError('auth', 'Forager rejected the API key.', 401);
  }
  if (response.status === 402) {
    throw new ForagerError('credits', 'Forager credits are exhausted. Nothing was charged.', 402);
  }
  if (response.status === 403) {
    throw new ForagerError('account', 'The Forager key cannot access this account. Check FORAGER_ACCOUNT_ID.', 403);
  }
  if (response.status === 429) {
    throw new ForagerError('rate-limited', 'Forager rate limit reached. Try again later.', 429);
  }
  if (response.status === 400) {
    throw new ForagerError('bad-request', 'Forager rejected the request body.', 400);
  }
  if (!response.ok) {
    throw new ForagerError('server', 'Forager returned an unexpected error.', response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ForagerError('server', 'Forager returned an unreadable response.', response.status);
  }

  const results = asRecord(payload)['search_results'];
  if (!Array.isArray(results)) {
    throw new ForagerError('server', 'Forager returned an unreadable response.', response.status);
  }

  const companies = results
    .map(toCompanySummary)
    .filter((company): company is ForagerCompany => company !== null);
  if (companies.length === 0) {
    return null;
  }
  const exactMatch = companies.find(
    (company) => company.domain?.toLowerCase().replace(/^www\./, '') === normalizedDomain
  );
  return exactMatch ?? companies[0];
}