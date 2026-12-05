import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseAuth } from '../src/auth/supabase-auth.js';
import { createSupabaseUserVerifier } from '../src/auth/supabase-user.js';

const opts = { url: 'https://example.supabase.co', publishableKey: 'fixture' };
const unavailable = (error) => error.status === 503 && error.code === 'auth_unavailable';

test('refresh treats a malformed successful upstream response as unavailable, not signed out', async () => {
  const auth = createSupabaseAuth({ ...opts, fetchImpl: async () => Response.json({}) });
  await assert.rejects(auth.refresh('fixture-refresh'), unavailable);
});

test('user verification treats a malformed successful upstream response as unavailable, not invalid credentials', async () => {
  const verify = createSupabaseUserVerifier({ ...opts, fetchImpl: async () => Response.json({}) });
  await assert.rejects(verify('fixture.token.value'), unavailable);
});

test('explicit upstream authentication rejection remains unauthenticated', async () => {
  const fetchImpl = async () => Response.json({}, { status: 401 });
  assert.equal(await createSupabaseAuth({ ...opts, fetchImpl }).refresh('fixture-refresh'), null);
  assert.equal(await createSupabaseUserVerifier({ ...opts, fetchImpl })('fixture.token.value'), null);
});
