import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { HttpError } from '../http/errors.js';
import { ToolError } from './registry.js';

// Confirmation for tools that change something (risk 'write' or 'money').
// The model can never confirm. When it asks for such a tool, the server makes
// a pending action instead: a signed token (HMAC-SHA256) naming the caller,
// the tool, the exact checked arguments, the conversation and an expiry
// (10 minutes). The page shows a card whose text code builds from the tool's
// declared description and the arguments, never from the model's words.
// Confirm re-checks everything (owner, tool, permissions, arguments) through
// the registry with confirmed = true, and atomically claims a durable checkpoint.
// An uncertain outcome is never automatically replayed.

const TTL_MS = 10 * 60_000;
// Must not exceed the checkpoint retention window after token expiry.
const INTENT_TTL_MS = 24 * 60 * 60_000;
const canonical = (v) => Array.isArray(v) ? '[' + v.map(canonical).join(',') + ']'
  : v !== null && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}'
    : JSON.stringify(v);
const b64 = (x) => Buffer.from(x).toString('base64url');

export function summarize(tool, args) {
  const parts = Object.entries(args).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 60)}`);
  return `${tool.description.replace(/\s*\(from [^)]*\)$/, '')}${parts.length ? ' — ' + parts.join(', ') : ''}`.slice(0, 300);
}

export function createConfirmations({ secret, store, tools, conversations, logger, now = () => Date.now() }) {
  // Preserve v3 intent identities so already-executed actions stay deduplicated.
  const key = createHmac('sha256', String(secret)).update('nasrinai/tool-confirmations/v3').digest();
  const signingKey = createHmac('sha256', String(secret)).update('nasrinai/tool-confirmations/v4').digest();
  const sign = (payload) => createHmac('sha256', signingKey).update(payload).digest();
  const registryFor = (caller) => (tools.forCaller ? tools.forCaller(caller) : tools);

  function read(caller, token) {
    const [payload, mac] = String(token || '').split('.');
    if (!payload || !mac || payload.length > 6000) throw new HttpError(400, 'invalid_action', 'This request is no longer valid. Please ask again.');
    const given = Buffer.from(mac, 'base64url');
    const want = sign(payload);
    if (given.length !== want.length || !timingSafeEqual(given, want)) throw new HttpError(400, 'invalid_action', 'This request is no longer valid. Please ask again.');
    let p;
    try { p = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { throw new HttpError(400, 'invalid_action', 'This request is no longer valid. Please ask again.'); }
    if (p.v !== 4) throw new HttpError(400, 'invalid_action', 'This request is no longer valid. Please ask again.');
    if (p.t !== caller.tenantId || p.a !== caller.actor.type || p.i !== caller.actor.id) throw new HttpError(404, 'not_found', 'Not found.');
    if (!(p.e > now())) throw new HttpError(410, 'action_expired', 'This action has expired. Ask again.');
    return p;
  }

  const scope = (p) => ({ id: p.id, conversationId: p.c, tenantId: p.t, ownerType: p.a, ownerId: p.i });
  async function spend(p, cancel = false) {
    const state = await store.claimActionCheckpoint({ ...scope(p), expiresAt: new Date(p.e).toISOString(), cancel });
    if (state === 'claimed') return;
    if (state === 'not_found') throw new HttpError(404, 'not_found', 'Not found.');
    if (state === 'expired') throw new HttpError(410, 'action_expired', 'This action has expired. Ask again.');
    const detail = state === 'succeeded' ? 'The connector reported success for this action.'
      : state === 'cancelled' ? 'This action was cancelled.'
      : 'This action was already claimed. Check the external system before trying again.';
    throw new HttpError(409, 'action_used', detail);
  }
  async function finish(p, state) {
    if (!await store.finishActionCheckpoint({ ...scope(p), state })) {
      throw new HttpError(503, 'action_outcome_unknown', 'The action outcome could not be recorded. Check the external system before trying again.');
    }
  }

  const workflowScope = p => ({ id: p.w.id, tenantId: p.t, ownerId: p.i });
  async function claimWorkflow(p) {
    if (!p.w) return;
    const w = workflowScope(p);
    // A previous process may have committed its action evidence before updating
    // the workflow. Reconcile predecessors before checking the next claim.
    for (let ordinal = 1; ordinal < p.w.ordinal; ordinal++) {
      if (await store.workflowStep({ ...w, ordinal, op: 'observe' }) !== 'succeeded')
        throw new HttpError(409, 'workflow_blocked', 'Complete the previous verified step first.');
    }
    const state = await store.workflowStep({ ...w, ordinal: p.w.ordinal, op: 'claim' });
    if (state === 'claimed') return;
    if (state === 'expired') throw new HttpError(410, 'action_expired', 'This workflow has expired.');
    if (state === 'not_found') throw new HttpError(404, 'not_found', 'Not found.');
    if (state === 'blocked') throw new HttpError(409, 'workflow_blocked', 'Complete the previous verified step first.');
    throw new HttpError(409, 'action_used', 'This step was already claimed. Check the external system before trying again.');
  }
  async function observeWorkflow(p) {
    if (!p.w) return;
    try { await store.workflowStep({ ...workflowScope(p), ordinal: p.w.ordinal, op: 'observe' }); }
    catch { logger.warn('workflow observation unavailable; action checkpoint retained'); }
  }

  return {
    // Only called by the server after the registry validates proposed actions.
    // One immutable plan per saved user turn. Different proposals on regeneration
    // are refused instead of silently changing the original approval order.
    async bindWorkflow(caller, { cards, conversationId, userMessage }) {
      if (caller.actor.type !== 'user') return cards.slice(0, 1);
      const unique = new Map();
      for (const card of cards) {
        const p = read(caller, card.token);
        if (p.c !== conversationId || p.w) throw new Error('invalid workflow card');
        if (!unique.has(p.id)) unique.set(p.id, { card, p });
      }
      const actions = [...unique.values()];
      const id = userMessage.id;
      const bound = actions.map(({ card, p }, index) => {
        const payload = b64(JSON.stringify({ ...p, w: { id, ordinal: index + 1 } }));
        if (payload.length > 6000) throw new HttpError(400, 'invalid_action', 'This action is too large to confirm.');
        return { ...card, token: payload + '.' + sign(payload).toString('base64url'), workflow: { id, ordinal: index + 1, total: actions.length } };
      });
      const state = await store.createWorkflowPlan({ id, conversationId, tenantId: caller.tenantId, ownerId: caller.actor.id,
        userMessageId: userMessage.id, version: 1, actionIds: actions.map(({ p }) => p.id) });
      if (state !== 'created' && state !== 'existing')
        throw new HttpError(state === 'expired' ? 410 : 409, 'workflow_unavailable', 'The saved action plan cannot be changed. Check previous actions before starting a new request.');
      return bound;
    },

    // A pending action for a tool call that needs confirmation.
    // args: the call's arguments (string or object), already checked by the registry.
    async create(caller, { name, args, conversationId, userMessage = null }) {
      const reg = await registryFor(caller);
      const tool = reg.get(name);
      if (!tool) throw new Error('unknown tool');
      const parsed = typeof args === 'string' ? (args.trim() ? JSON.parse(args) : {}) : (args || {});
      let id = randomUUID(), expires = now() + TTL_MS;
      // Only a server-owned saved user message defines an intent. Different
      // turns or changed arguments are separate actions, requiring confirmation.
      if (userMessage) {
        const created = Date.parse(userMessage.createdAt);
        if (userMessage.role !== 'user' || !userMessage.id || !Number.isFinite(created)
            || created > now() + 60_000 || created + INTENT_TTL_MS <= now()) {
          throw new HttpError(410, 'action_expired', 'This action request is too old. Check the external system and ask in a new message if needed.');
        }
        expires = Math.min(expires, created + INTENT_TTL_MS);
        const digest = createHmac('sha256', key).update(canonical([
          'intent/v1', caller.tenantId, caller.actor.type, caller.actor.id, conversationId, userMessage.id, name, parsed
        ])).digest('hex');
        // UUID-shaped opaque keyed identity; no raw arguments in the database.
        id = digest.slice(0, 8) + '-' + digest.slice(8, 12) + '-8' + digest.slice(13, 16)
          + '-a' + digest.slice(17, 20) + '-' + digest.slice(20, 32);
      }
      const p = { v: 4, id, t: caller.tenantId, a: caller.actor.type, i: caller.actor.id, n: name, g: parsed, c: conversationId, e: expires };
      const payload = b64(JSON.stringify(p));
      return { token: `${payload}.${sign(payload).toString('base64url')}`, tool: name, risk: tool.risk, summary: summarize(tool, parsed), expires_at: new Date(p.e).toISOString() };
    },

    // The person tapped Confirm: run it once, add the outcome to the chat.
    async confirm(caller, token) {
      const p = read(caller, token);
      const conv = await conversations.get(caller, p.c);   // owner-checked
      await claimWorkflow(p);
      await spend(p);
      const reg = await registryFor(caller);
      let result;
      try {
        result = await reg.run(caller, p.n, p.g, { confirmed: true, conversationId: p.c });
      } catch (err) {
        const msg = err instanceof ToolError ? err.message : 'The action could not finish.';
        await finish(p, 'uncertain');
        await observeWorkflow(p);
        const m = await conversations.add(conv, 'assistant', `Could not verify the action outcome: ${msg} Check the external system before trying again.`);
        logger.warn('confirmed action failed', { tool: p.n, code: err.code || 'error' });
        return { ok: false, message: { id: m.id, role: 'assistant', content: m.content } };
      }
      const ok = result?.ok === true;
      await finish(p, ok ? 'succeeded' : result?.ok === false ? 'rejected' : 'uncertain');
      await observeWorkflow(p);
      const text = ok ? `Done: ${summarize(reg.get(p.n), p.g)}.` : result?.ok === false
        ? `The business system reported failure (status ${Number(result.status) || 'unknown'}). Check it before trying again.`
        : 'Could not verify the action outcome. Check the external system before trying again.';
      const m = await conversations.add(conv, 'assistant', text);
      logger.info('confirmed action', { tool: p.n, ok });
      return { ok, message: { id: m.id, role: 'assistant', content: m.content } };
    },

    async cancel(caller, token) {
      const p = read(caller, token);
      await conversations.get(caller, p.c);
      await claimWorkflow(p);
      await spend(p, true);
      await observeWorkflow(p);
      return { cancelled: true };
    }
  };
}
