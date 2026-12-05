import { getOpenRouterModel } from './openrouter-tier-routing.js';

/**
 * Apply tier and capability checks to configured and live-discovered models.
 * Registry entries also have endpoint restrictions and assigned tiers.
 */
export function isOpenRouterChatCandidateEligible({ modelId, tier, paidQuick = false, task = 'chat', verifiedIds = [] }) {
  if (typeof modelId !== 'string' || !modelId.trim() || modelId === 'openrouter/free') return false;
  const model = getOpenRouterModel(modelId);
  const isFreeQuick = tier === 'nasrinai' && paidQuick !== true;
  const isFreeVariant = /:free$/i.test(modelId);
  const verified = verifiedIds instanceof Set ? verifiedIds : new Set(verifiedIds || []);
  if (!model) {
    if (isFreeQuick) return isFreeVariant && verified.has(modelId);
    return !isFreeVariant;
  }

  if (model.inferred && !verified.has(modelId)) return false;
  if (model.endpoint !== 'chat') return false;
  if (!['text', 'coding'].includes(model.category)) return false;
  if (model.category === 'coding' && !['coding', 'debugging'].includes(task)) return false;

  const allowedTiers = model.tiers;
  if (isFreeQuick) {
    return modelId === 'openai/gpt-6-luna'
      ? allowedTiers.includes('guest-fallback') || allowedTiers.includes('quick-free-fallback')
      : isFreeVariant && (allowedTiers.includes('guest') || allowedTiers.includes('quick-free'));
  }
  const effectiveTier = tier === 'nasrinai' ? 'quick-paid' : tier;
  return allowedTiers.includes(effectiveTier) && !isFreeVariant;
}
