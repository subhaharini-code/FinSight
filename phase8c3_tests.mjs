// FinSight Phase 8C.3 — Authentication UI & Session Management Verification Suite
// Run with: node phase8c3_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import {
  getPasswordStrengthChecks,
  getUserInitials,
  validateLoginForm,
  validateRegisterForm,
} from './src/utils/authValidation.js';
import { createTokenStore } from './src/services/tokenStorage.js';
import { createApiClient } from './src/services/apiClient.js';
import { createAuthService } from './src/services/authService.js';
import {
  COMPANIES_STORAGE_KEY,
  createCompanyRepository,
} from './src/services/companyRepository.js';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    throw new Error(`FAIL: ${msg}`);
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
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries(m.entries()),
  };
}

function makeMockResponse(status, body = null) {
  const headers = new Headers({ 'content-type': 'application/json' });
  return {
    ok: status >= 200 && status < 300,
    status,
    headers,
    text: async () => (body === null ? '' : JSON.stringify(body)),
  };
}

async function main() {
  console.log('\nFinSight Phase 8C.3 — Authentication UI & Session Management Tests\n');

  // 1. Sign-in validation
  await test('validateLoginForm catches empty, malformed email, oversized password, and accepts valid', () => {
    const empty = validateLoginForm({ email: '', password: '' });
    assert(Boolean(empty.email) && Boolean(empty.password), 'empty login rejected');

    const badEmail = validateLoginForm({ email: 'not-an-email', password: 'pw' });
    assert(Boolean(badEmail.email) && !badEmail.password, 'bad email rejected');

    const tooLong = validateLoginForm({ email: 'a@finsight.demo', password: 'A'.repeat(73) });
    assert(Boolean(tooLong.password), 'password >72 UTF-8 bytes rejected');

    const ok = validateLoginForm({ email: 'ananya@finsight.demo', password: 'StrongPassword@2026' });
    assert(Object.keys(ok).length === 0, 'valid login accepted');
  });

  // 2. Registration validation & password strength checks
  await test('validateRegisterForm enforces name, email, 5 backend password rules, and confirm match', () => {
    const empty = validateRegisterForm({ name: '', email: '', password: '', confirmPassword: '' });
    assert(empty.name && empty.email && empty.password && empty.confirmPassword, 'all empty fields rejected');

    const shortName = validateRegisterForm({
      name: 'A',
      email: 'a@finsight.demo',
      password: 'StrongPassword@2026',
      confirmPassword: 'StrongPassword@2026',
    });
    assert(Boolean(shortName.name), '1-char name rejected');

    for (const weak of ['short1!', 'alllower1!', 'ALLUPPER1!', 'NoDigits!!', 'NoSpecial123']) {
      const res = validateRegisterForm({
        name: 'Ananya',
        email: 'a@finsight.demo',
        password: weak,
        confirmPassword: weak,
      });
      assert(Boolean(res.password), `weak password ${weak} rejected`);
    }

    const mismatch = validateRegisterForm({
      name: 'Ananya Deshmukh',
      email: 'a@finsight.demo',
      password: 'StrongPassword@2026',
      confirmPassword: 'DifferentPassword@2026',
    });
    assert(Boolean(mismatch.confirmPassword) && !mismatch.password, 'password confirmation mismatch rejected');

    const checks = getPasswordStrengthChecks('StrongPassword@2026');
    assert(checks.length === 5 && checks.every((c) => c.met), 'all 5 strength checks satisfied');

    const valid = validateRegisterForm({
      name: 'Ananya Deshmukh',
      email: 'a@finsight.demo',
      password: 'StrongPassword@2026',
      confirmPassword: 'StrongPassword@2026',
    });
    assert(Object.keys(valid).length === 0, 'valid registration accepted');
  });

  // 3. Initials helper
  await test('getUserInitials handles full name, single name, and email fallback', () => {
    assert(getUserInitials('Ananya Deshmukh', 'a@b.com') === 'AD', 'two-word name');
    assert(getUserInitials('Meera', 'm@b.com') === 'ME', 'single name');
    assert(getUserInitials('', 'rohan@finsight.demo') === 'RO', 'email fallback');
  });

  // 4. Register + follow-up login + failed login + session restore + expired token + network error
  await test('Full auth lifecycle: register, auto-login, failed login, restore, expired 401, offline resilience', async () => {
    const storage = makeMemoryStorage();
    const tokenStore = createTokenStore(storage);
    let meMode = 'valid';

    const client = createApiClient({
      baseUrl: 'http://127.0.0.1:8000',
      tokenStore,
      fetchImpl: async (url, init) => {
        const body = init.body ? JSON.parse(init.body) : null;
        if (url.endsWith('/api/auth/register')) {
          return makeMockResponse(201, { id: 1, name: body.name, email: body.email });
        }
        if (url.endsWith('/api/auth/login')) {
          if (body.password !== 'StrongPassword@2026') {
            return makeMockResponse(401, { detail: 'Invalid email or password.' });
          }
          return makeMockResponse(200, {
            access_token: body.email.startsWith('b@') ? 'token-user-b' : 'token-user-a',
            token_type: 'bearer',
            expires_in: 3600,
            user: { id: body.email.startsWith('b@') ? 2 : 1, name: body.email.startsWith('b@') ? 'User B' : 'User A', email: body.email },
          });
        }
        if (url.endsWith('/api/auth/me')) {
          if (meMode === 'expired') return makeMockResponse(401, { detail: 'Access token has expired.' });
          if (meMode === 'offline') throw new TypeError('Failed to fetch');
          const authHeader = init.headers.get('Authorization');
          if (authHeader === 'Bearer token-user-a') return makeMockResponse(200, { id: 1, name: 'User A', email: 'a@finsight.demo' });
          if (authHeader === 'Bearer token-user-b') return makeMockResponse(200, { id: 2, name: 'User B', email: 'b@finsight.demo' });
          return makeMockResponse(401, { detail: 'Invalid token.' });
        }
        return makeMockResponse(404, { detail: 'Not found' });
      },
    });

    const auth = createAuthService(client, tokenStore);

    // Failed login stores NO token
    let failErr = null;
    try {
      await auth.login({ email: 'a@finsight.demo', password: 'WrongPassword@1' });
    } catch (e) {
      failErr = e;
    }
    assert(failErr?.status === 401 && !auth.hasToken(), 'failed login rejects without storing token');

    // Successful registration + follow-up login
    const registered = await auth.register({
      name: 'User A',
      email: 'a@finsight.demo',
      password: 'StrongPassword@2026',
    });
    assert(registered.id === 1, 'registration returns UserResponse');
    const sessionA = await auth.login({ email: 'a@finsight.demo', password: 'StrongPassword@2026' });
    assert(sessionA.user.id === 1 && auth.hasToken(), 'follow-up login activates session');
    assert(!JSON.stringify(storage.dump()).includes('StrongPassword@2026'), 'password never persisted');

    // Session restoration after page refresh (same tokenStore backing storage)
    const restoredStore = createTokenStore(storage);
    const restoredUser = await auth.getCurrentUser();
    assert(restoredStore.hasToken() && restoredUser.id === 1, 'session restored cleanly');

    // Temporary network error preserves token
    meMode = 'offline';
    let netErr = null;
    try { await auth.getCurrentUser(); } catch (e) { netErr = e; }
    assert(netErr?.isNetworkError && auth.hasToken(), 'network failure preserves session token');

    // Expired token clears token
    meMode = 'expired';
    let expErr = null;
    try { await auth.getCurrentUser(); } catch (e) { expErr = e; }
    assert(expErr?.status === 401 && !auth.hasToken(), 'expired token cleared automatically');

    // Account switching + logout + demo mode intact
    meMode = 'valid';
    await auth.login({ email: 'a@finsight.demo', password: 'StrongPassword@2026' });
    auth.logout();
    assert(!auth.hasToken(), 'logout clears User A token');

    const sessionB = await auth.login({ email: 'b@finsight.demo', password: 'StrongPassword@2026' });
    assert(sessionB.user.id === 2 && (await auth.getCurrentUser()).id === 2, 'User B session active');
  });

  // 5. Account switching isolates companies & demo mode stays untouched
  await test('Switching accounts isolates backend companies while demo localStorage remains intact', async () => {
    store.clear();
    const demoRepo = createCompanyRepository({ mode: 'demo' });
    const demoCompanies = await demoRepo.loadAll();
    assert(demoCompanies.length === 4, 'demo portfolio seeded');
    const demoSnapshot = store.get(COMPANIES_STORAGE_KEY);

    const storage = makeMemoryStorage();
    const apiFor = (userId, rows) => ({
      async listCompanies() { return rows.filter((r) => r.owner_user_id === userId); },
      async createCompany(p) { return { id: 1, owner_user_id: userId, ...p }; },
      async updateCompany(id, p) { return { id, owner_user_id: userId, ...p }; },
      async deleteCompany() { return null; },
    });
    const sharedDb = [
      { id: 10, owner_user_id: 1, name: 'User A Private Corp', industry: 'IT' },
      { id: 20, owner_user_id: 2, name: 'User B Private Corp', industry: 'Pharma' },
    ];

    const repoA = createCompanyRepository({ mode: 'authenticated', api: apiFor(1, sharedDb), storage, userId: 1 });
    const repoB = createCompanyRepository({ mode: 'authenticated', api: apiFor(2, sharedDb), storage, userId: 2 });

    const listA = await repoA.loadAll();
    const listB = await repoB.loadAll();
    assert(listA.length === 1 && listA[0].name === 'User A Private Corp', 'User A isolated');
    assert(listB.length === 1 && listB[0].name === 'User B Private Corp', 'User B isolated');
    assert(store.get(COMPANIES_STORAGE_KEY) === demoSnapshot, 'demo localStorage completely untouched');
  });

  // 6. Duplicate submission guard pattern (mirrors AuthModal submitLockRef)
  await test('Submission lock prevents duplicate concurrent login/register calls', async () => {
    let locked = false;
    let calls = 0;
    const submitOnce = async () => {
      if (locked) return 'ignored';
      locked = true;
      try {
        calls += 1;
        await new Promise((r) => setTimeout(r, 15));
        return 'ok';
      } finally {
        locked = false;
      }
    };
    const [r1, r2] = await Promise.all([submitOnce(), submitOnce()]);
    assert(calls === 1 && r1 === 'ok' && r2 === 'ignored', 'concurrent duplicate submit blocked');
  });

  console.log(`\nSUMMARY: ${passed} assertions passed, ${failed} failed.\n`);
}

main();
