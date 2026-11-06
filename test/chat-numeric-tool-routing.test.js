import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAY_NEED_TOOLS } from '../src/chat.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { buildTestApp, serve, bearer, postJson, USER_TOKEN } from './helpers.js';

test('numeric writing instructions are not interpreted as requests for executable tools', () => {
  for (const prompt of [
    'Explain the role of the water cycle in 15 words.',
    'Give 3 reasons to save money.',
    'Write a 200-word story about a cat.',
    'Summarize these 2 paragraphs.'
  ]) assert.equal(MAY_NEED_TOOLS.test(prompt), false, prompt);
});

test('explicit calculation, conversion, time and research intents still request tools', () => {
  for (const prompt of [
    'Calculate 15% of 200',
    'What is 2 + 2 times 7, explain',
    'How much is 12 multiplied by 3?',
    'Convert 7 cups to milliliters',
    'What time is it now?',
    'Search for nearby cafes',
    'Check the delivery status of my order'
  ]) assert.equal(MAY_NEED_TOOLS.test(prompt), true, prompt);
});

test('a normal numeric writing question succeeds when the only eligible provider cannot use tools', async () => {
  const provider = createFakeProvider();
  provider.capabilities = () => ({ local: false, dataLeavesServer: true, tools: false,
    vision: false, pdf: false, trainsOnData: false });
  const built = buildTestApp({
    provider,
    env: { AI_PROVIDER: 'fake', ROUTING: 'smart', ROUTE_LEVEL_1: 'openai:gpt-5.4-nano' }
  });
  const server = await serve(built.app);
  try {
    const response = await postJson(server.url + '/v1/chat',
      { message: 'Explain the role of the water cycle in 15 words.' }, bearer(USER_TOKEN));
    assert.equal(response.status, 200, 'the number 15 must not exclude a text-only backup');
    const body = await response.json();
    assert.equal(body.message.role, 'assistant');
    assert.ok(body.message.content.length > 0);
    assert.equal(provider.calls.length, 1);
    assert.equal(provider.calls[0].tools?.length || 0, 0, 'unnecessary tool schemas must not be sent');
  } finally { await server.close(); }
});
