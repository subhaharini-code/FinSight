// FinSight Phase 8C.1 — Frontend API Integration Foundation Verification Suite
// Run with: node phase8c1_tests.mjs

import {
  DEFAULT_API_BASE_URL,
  buildApiUrl,
  resolveApiBaseUrl,
} from './src/services/apiConfig.js';
import { createTokenStore } from './src/services/tokenStorage.js';
import {
  ApiError,
  createApiClient,
  parseFastApiError,
} from './src/services/apiClient.js';
import { createAuthService } from './src/services/authService.js';
import { createCompanyApi } from './src/services/companyApi.js';
import { createFinancialYearApi } from './src/services/financialYearApi.js';
import { createStatementApi } from './src/services/statementApi.js';
import { createScenarioApi } from './src/services/scenarioApi.js';
import { HEALTH_STATUS, createHealthApi } from './src/services/healthApi.js';
import {
  formatDecimalString,
  isDecimalString,
  toDecimalStringOrNull,
} from './src/services/decimalUtils.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (!condition) {
    failed += 1;
    throw new Error(`FAIL: ${message}`);
  }
  passed += 1;
}

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    process.exitCode = 1;
  }
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => Object.fromEntries(map.entries()),
  };
}

function makeMockResponse(status, body = null, contentType = 'application/json') {
  const headers = new Headers();
  if (contentType) headers.set('content-type', contentType);
  const textBody = body === null || body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers,
    text: async () => textBody,
  };
}

async function main() {
  console.log('\nFinSight Phase 8C.1 — Frontend API Integration Foundation Tests\n');

  // 1. API Config & URL builder
  await test('API base URL config, normalization, fallback & query params', () => {
    assert(resolveApiBaseUrl('') === DEFAULT_API_BASE_URL, 'empty falls back to default');
    assert(resolveApiBaseUrl('http://127.0.0.1:8000///') === 'http://127.0.0.1:8000', 'strips trailing slashes');
    assert(resolveApiBaseUrl('ftp://invalid.local') === DEFAULT_API_BASE_URL, 'rejects non-http(s) scheme');
    assert(resolveApiBaseUrl('not-a-url') === DEFAULT_API_BASE_URL, 'rejects malformed URL');

    const url = buildApiUrl('/api/companies', { industry: 'IT', search: '', limit: null, offset: 0 }, 'http://localhost:8000/');
    assert(url === 'http://localhost:8000/api/companies?industry=IT&offset=0', `unexpected URL: ${url}`);
  });

  // 2. Successful GET / POST / Bearer token attachment / 204 response
  await test('Successful GET/POST, Bearer header attachment, auth:false omission, and 204 handling', async () => {
    const storage = makeMemoryStorage();
    const tokenStore = createTokenStore(storage);
    tokenStore.setToken('sample-jwt-token');

    const calls = [];
    const client = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore,
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        if (init.method === 'DELETE') return makeMockResponse(204, null, '');
        return makeMockResponse(200, { ok: true });
      },
    });

    const getRes = await client.get('/api/companies');
    assert(getRes.ok === true, 'GET JSON parsed');
    assert(calls[0].init.headers.get('Authorization') === 'Bearer sample-jwt-token', 'Bearer attached');
    assert(calls[0].init.headers.get('Content-Type') === null, 'no Content-Type on bodyless GET');

    await client.post('/api/auth/login', { email: 'a@b.com', password: 'x' }, { auth: false });
    assert(calls[1].init.headers.get('Authorization') === null, 'Authorization omitted when auth:false');
    assert(calls[1].init.headers.get('Content-Type') === 'application/json', 'JSON Content-Type set on POST');
    assert(JSON.parse(calls[1].init.body).email === 'a@b.com', 'JSON body serialized');

    const delRes = await client.delete('/api/companies/7');
    assert(delRes === null, '204 returns null cleanly');
  });

  // 3. FastAPI 422 / 403 / 404 / 409 / 500 error parsing (no stack trace leaks)
  await test('FastAPI 422 validation error parsing & safe 500 messages', () => {
    const parsed422 = parseFastApiError(422, {
      detail: [
        { loc: ['body', 'assumptions_json', 'revenueGrowthPct'], msg: 'Value error, must be finite' },
        { loc: ['body', 'fiscal_year'], msg: 'Invalid fiscal year format.' },
      ],
    });
    assert(parsed422.fieldErrors['assumptions_json.revenueGrowthPct'] === 'must be finite', 'field error stripped Value error prefix');
    assert(parsed422.fieldErrors.fiscal_year === 'Invalid fiscal year format.', 'fiscal_year mapped');
    assert(parsed422.message.includes('fiscal_year'), 'combined readable message');

    const parsed500 = parseFastApiError(500, { detail: 'Traceback (most recent call last): secret' });
    assert(!parsed500.message.includes('Traceback') && !parsed500.message.includes('secret'), '500 strips traceback');
  });

  // 4. 401 handling clears invalid token & notifies handler; network error preserves token
  await test('401 clears token and invokes handler; network errors preserve token', async () => {
    const storage = makeMemoryStorage();
    const tokenStore = createTokenStore(storage);
    tokenStore.setToken('expired-jwt');
    let unauthorizedCalls = 0;

    const client401 = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore,
      onUnauthorized: () => { unauthorizedCalls += 1; },
      fetchImpl: async () => makeMockResponse(401, { detail: 'Access token has expired.' }),
    });

    let caught401 = null;
    try {
      await client401.get('/api/auth/me');
    } catch (err) {
      caught401 = err;
    }
    assert(caught401 instanceof ApiError && caught401.status === 401 && caught401.isAuthError, 'ApiError 401');
    assert(tokenStore.getToken() === null, 'token cleared on 401');
    assert(unauthorizedCalls === 1, 'unauthorized handler invoked once');

    // Network failure MUST NOT wipe stored token or trigger unauthorized logout
    tokenStore.setToken('valid-offline-jwt');
    const clientNet = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore,
      onUnauthorized: () => { unauthorizedCalls += 1; },
      fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
    });

    let caughtNet = null;
    try {
      await clientNet.get('/api/auth/me');
    } catch (err) {
      caughtNet = err;
    }
    assert(caughtNet instanceof ApiError && caughtNet.isNetworkError, 'network error flagged');
    assert(tokenStore.getToken() === 'valid-offline-jwt', 'token preserved on network error');
    assert(unauthorizedCalls === 1, 'unauthorized handler NOT invoked on network error');
  });

  // 5. AbortController cancellation
  await test('AbortController cancels request cleanly without clearing token', async () => {
    const tokenStore = createTokenStore(makeMemoryStorage());
    tokenStore.setToken('keep-me');
    const controller = new AbortController();
    const client = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore,
      fetchImpl: async (_url, { signal }) => {
        if (signal.aborted) {
          const e = new Error('Aborted');
          e.name = 'AbortError';
          throw e;
        }
        return makeMockResponse(200, { ok: true });
      },
    });
    controller.abort();
    let caught = null;
    try {
      await client.get('/api/companies', { signal: controller.signal });
    } catch (err) {
      caught = err;
    }
    assert(caught?.isAborted === true && tokenStore.getToken() === 'keep-me', 'aborted cleanly, token intact');
  });

  // 6. Auth service lifecycle (register, login, me, logout — no password persisted)
  await test('authService register, login, getCurrentUser, logout without leaking password/token', async () => {
    const storage = makeMemoryStorage();
    const tokenStore = createTokenStore(storage);
    const seen = [];
    const client = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore,
      fetchImpl: async (url, init) => {
        seen.push({ url, init });
        if (url.endsWith('/api/auth/register')) return makeMockResponse(201, { id: 1, name: 'Ananya', email: 'a@finsight.demo' });
        if (url.endsWith('/api/auth/login')) {
          return makeMockResponse(200, {
            access_token: 'jwt-secret-123',
            token_type: 'bearer',
            expires_in: 3600,
            user: { id: 1, name: 'Ananya', email: 'a@finsight.demo' },
          });
        }
        if (url.endsWith('/api/auth/me')) return makeMockResponse(200, { id: 1, name: 'Ananya', email: 'a@finsight.demo' });
        return makeMockResponse(404, { detail: 'Not found' });
      },
    });

    const auth = createAuthService(client, tokenStore);
    await auth.register({ name: 'Ananya', email: 'a@finsight.demo', password: 'StrongPassword@2026' });
    const session = await auth.login({ email: 'a@finsight.demo', password: 'StrongPassword@2026' });
    assert(!('access_token' in session), 'raw access_token omitted from returned session object');
    assert(session.user.email === 'a@finsight.demo', 'user returned');
    assert(auth.hasToken() === true, 'token stored in isolated store');
    assert(!JSON.stringify(storage.dump()).includes('StrongPassword@2026'), 'password never persisted');

    const me = await auth.getCurrentUser();
    assert(me.id === 1 && seen[2].init.headers.get('Authorization') === 'Bearer jwt-secret-123', '/me authenticated');

    auth.logout();
    assert(auth.hasToken() === false, 'logout clears token');
  });

  // 7. API Service Modules: URL, method, query params, payload & Decimal precision preservation
  await test('companyApi, financialYearApi, statementApi, scenarioApi routes & Decimal precision', async () => {
    const calls = [];
    const client = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore: createTokenStore(makeMemoryStorage()),
      fetchImpl: async (url, init) => {
        calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
        if (url.endsWith('/income-statement') && init.method === 'GET') {
          return makeMockResponse(200, { revenue: '99999999999999.1234', cogs: null });
        }
        return makeMockResponse(200, { ok: true });
      },
    });

    const companies = createCompanyApi(client);
    await companies.listCompanies({ industry: 'Pharma', search: 'Kaveri' });
    assert(calls.at(-1).url === 'http://127.0.0.1:8000/api/companies?industry=Pharma&search=Kaveri', 'company list query');
    await companies.createCompany({ name: 'X', industry: 'IT' });
    await companies.getCompany(5);
    await companies.updateCompany(5, { location: 'Pune' });
    await companies.deleteCompany(5);

    const fys = createFinancialYearApi(client);
    await fys.createFinancialYear(5, { fiscal_year: 'FY 2025-26' });
    assert(calls.at(-1).url.endsWith('/api/companies/5/financial-years') && calls.at(-1).method === 'POST', 'FY create');
    await fys.listFinancialYears(5);
    await fys.getFinancialYear(5, 9);
    await fys.updateFinancialYear(5, 9, { currency: 'USD_M' });
    await fys.deleteFinancialYear(5, 9);

    const stmts = createStatementApi(client);
    await stmts.upsertIncomeStatement(5, 9, { revenue: '99999999999999.1234', cogs: '0.0000', other_operating_income: null });
    assert(calls.at(-1).method === 'PUT' && calls.at(-1).url.endsWith('/income-statement'), 'income PUT upsert');
    assert(calls.at(-1).body.revenue === '99999999999999.1234', 'exact Decimal string preserved in payload');
    assert(calls.at(-1).body.cogs === '0.0000', 'zero Decimal string preserved');
    assert(calls.at(-1).body.other_operating_income === null, 'null preserved distinctly from zero');

    const incGet = await stmts.getIncomeStatement(5, 9);
    assert(typeof incGet.revenue === 'string' && incGet.revenue === '99999999999999.1234', 'response Decimal string NOT float-coerced');
    assert(incGet.cogs === null, 'response null NOT coerced to 0');
    await stmts.upsertBalanceSheet(5, 9, { cash_and_equivalents: '28.9000' });
    await stmts.getBalanceSheet(5, 9);
    await stmts.deleteBalanceSheet(5, 9);
    await stmts.upsertCashFlowStatement(5, 9, { opening_cash: '21.9000' });
    await stmts.getCashFlowStatement(5, 9);
    await stmts.deleteCashFlowStatement(5, 9);
    await stmts.deleteIncomeStatement(5, 9);

    const scenarios = createScenarioApi(client);
    await scenarios.createScenario(5, { name: 'Base', base_fiscal_year: 'FY 2025-26', assumptions_json: { revenueGrowthPct: 0 } });
    await scenarios.listScenarios(5, { baseFiscalYear: 'FY 2025-26', limit: 10, offset: 0 });
    assert(calls.at(-1).url.includes('base_fiscal_year=FY+2025-26&limit=10&offset=0'), 'scenario list params');
    await scenarios.getScenario(5, 3);
    await scenarios.updateScenario(5, 3, { name: 'Renamed' });
    await scenarios.deleteScenario(5, 3);

    // Decimal utility checks
    assert(isDecimalString('248.6000') === true && isDecimalString('abc') === false, 'isDecimalString');
    assert(toDecimalStringOrNull(null) === null && toDecimalStringOrNull(0) === '0.0000', 'toDecimalStringOrNull');
    assert(formatDecimalString('99999999999999.1234', 2) === '9,99,99,99,99,99,999.12', 'BigInt formatter preserves precision');
  });

  // 8. Backend Health Check discrimination
  await test('healthApi distinguishes available, database_disconnected, and unavailable', async () => {
    const makeHealth = (impl) => createHealthApi(createApiClient({ baseUrl: 'http://127.0.0.1:8000', fetchImpl: impl }));

    const ok = await makeHealth(async () =>
      makeMockResponse(200, { status: 'ok', database_connected: true, database_dialect: 'postgresql' })
    ).checkBackendHealth();
    assert(ok.status === HEALTH_STATUS.AVAILABLE && ok.backendAvailable && ok.databaseConnected, 'available');

    const degraded = await makeHealth(async () =>
      makeMockResponse(200, { status: 'degraded', database_connected: false, database_dialect: 'postgresql' })
    ).checkBackendHealth();
    assert(degraded.status === HEALTH_STATUS.DATABASE_DISCONNECTED && degraded.backendAvailable && !degraded.databaseConnected, 'db disconnected');

    const offline = await makeHealth(async () => {
      throw new TypeError('Connection refused');
    }).checkBackendHealth();
    assert(offline.status === HEALTH_STATUS.UNAVAILABLE && !offline.backendAvailable && !offline.databaseConnected, 'unavailable');
  });

  console.log(`\nSUMMARY: ${passed} assertions passed, ${failed} failed.\n`);
}

main();
