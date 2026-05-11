import { CLASS_ORDER } from './labels';

export const CONFIDENCE_CERTAIN = 0.7;

function severityRank(key, p, rms, crest) {
  let w = p;
  if (key === 'engine_knock' || key === 'brake_grind') w += 0.06;
  if (rms > 0.11) w += 0.04;
  if (crest > 11) w += 0.03;
  if (w >= 0.9) return 'critical';
  if (w >= 0.76) return 'moderate';
  return 'minor';
}

export function enrichDiagnosis(classifyResult, pipe) {
  const probs = classifyResult.probs;
  const ranked = CLASS_ORDER.map((key, i) => ({ key, p: probs[i], i })).sort((a, b) => b.p - a.p);
  const primary = ranked[0];
  const uncertain = primary.p < CONFIDENCE_CERTAIN;
  const multiFaults = ranked
    .filter((r) => r.key !== 'normal' && r.p > 0.18)
    .sort((a, b) => b.p - a.p)
    .slice(0, 3);
  const topFault = ranked.find((r) => r.key !== 'normal') || primary;
  const severity = uncertain ? 'minor' : severityRank(topFault.key, topFault.p, pipe.rms, pipe.crest);
  return {
    primaryKey: primary.key,
    primaryProb: primary.p,
    uncertain,
    multiFaults,
    severity,
    ranked,
  };
}
