import { CLASS_ORDER } from './labels';

function softmax(logits) {
  let max = logits[0];
  for (let i = 1; i < logits.length; i++) if (logits[i] > max) max = logits[i];
  const e = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    e[i] = Math.exp(logits[i] - max);
    sum += e[i];
  }
  for (let i = 0; i < logits.length; i++) e[i] /= sum;
  return e;
}

export function classifyFromPipeline(f) {
  const b = f.bands;
  const m = f.mfccMean;
  const s = f.mfccStd;
  const scores = {
    normal: 1,
    engine_knock: 1,
    belt_squeal: 1,
    brake_grind: 1,
    exhaust_rattle: 1,
  };

  if (f.rms < 0.02 && f.zcr < 0.05 && f.crest < 6) {
    scores.normal += 4;
  }
  if (f.rms < 0.04 && b[0] < 0.35 && b[4] < 0.4) {
    scores.normal += 2;
  }

  if (f.crest > 10 && b[2] > 0.45 && f.zcr > 0.08) {
    scores.engine_knock += 4;
  }
  if (m[1] > 2 || m[2] > 2) {
    scores.engine_knock += 1;
  }

  if (b[4] > 0.55 && f.rms > 0.04 && f.crest < 9) {
    scores.belt_squeal += 3;
  }
  if (s[4] > 1.2 && b[3] > 0.4) {
    scores.belt_squeal += 2;
  }

  if (f.rms > 0.08 && b[3] > 0.5 && f.zcr > 0.1) {
    scores.brake_grind += 3;
  }
  if (b[4] > 0.45 && f.crest > 8) {
    scores.brake_grind += 2;
  }

  if (b[0] > 0.5 && b[1] > 0.45 && f.rms > 0.05) {
    scores.exhaust_rattle += 3;
  }
  if (m[0] < -1 && b[2] < 0.35 && f.zcr < 0.09) {
    scores.exhaust_rattle += 1;
  }

  const logits = CLASS_ORDER.map((k) => Math.log(scores[k]));
  const probs = softmax(logits);
  let best = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[best]) best = i;
  }
  return {
    classKey: CLASS_ORDER[best],
    classIndex: best,
    probs,
  };
}
