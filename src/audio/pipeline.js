import { magnitudeSpectrumReal } from './fftSpectrum';
import { computeMfccFrames, summarizeMfccFrames } from './mfcc';

const BAND_EDGES = [0, 80, 250, 2000, 6000, 12000];

function bandPowersFromSpectrum(mag, sampleRate, fftSize) {
  const n = mag.length;
  const binHz = sampleRate / fftSize;
  const out = new Float32Array(5);
  for (let b = 0; b < 5; b++) {
    const lo = BAND_EDGES[b];
    const hi = BAND_EDGES[b + 1];
    const k0 = Math.max(0, Math.floor(lo / binHz));
    const k1 = Math.min(n - 1, Math.ceil(hi / binHz));
    let sum = 0;
    let count = 0;
    for (let k = k0; k <= k1; k++) {
      sum += mag[k];
      count++;
    }
    out[b] = count ? sum / count : 0;
  }
  let max = 1e-9;
  for (let i = 0; i < 5; i++) if (out[i] > max) max = out[i];
  for (let i = 0; i < 5; i++) out[i] /= max;
  return out;
}

function aggregateBands(samples, sampleRate, fftSize, hop) {
  const x = samples;
  const acc = new Float32Array(5);
  let frames = 0;
  for (let start = 0; start + fftSize <= x.length; start += hop) {
    const frame = x.subarray(start, start + fftSize);
    const mag = magnitudeSpectrumReal(frame, fftSize);
    const bp = bandPowersFromSpectrum(mag, sampleRate, fftSize);
    for (let i = 0; i < 5; i++) acc[i] += bp[i];
    frames++;
  }
  if (!frames) return new Float32Array(5);
  for (let i = 0; i < 5; i++) acc[i] /= frames;
  return acc;
}

function globalTimeFeatures(samples) {
  let sum = 0;
  let sumSq = 0;
  let peak = 0;
  let zc = 0;
  let prev = samples[0] || 0;
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const v = samples[i];
    sum += v;
    sumSq += v * v;
    const av = Math.abs(v);
    if (av > peak) peak = av;
    if ((v >= 0) !== (prev >= 0)) zc++;
    prev = v;
  }
  const mean = sum / Math.max(1, n);
  const rms = Math.sqrt(sumSq / Math.max(1, n));
  const zcr = zc / Math.max(1, n - 1);
  const crest = peak / Math.max(1e-9, rms);
  return { rms, mean, zcr, crest, peak };
}

/**
 * Full offline analysis: FFT band energies, MFCC-13 stats, time-domain cues.
 * @param {Float32Array} samples mono
 * @param {number} sampleRate
 */
export function runAudioPipeline(samples, sampleRate) {
  const fftSize = 512;
  const hop = 160;
  const mfccFrames = computeMfccFrames(samples, sampleRate, { fftSize, hop, nMels: 26, nMfcc: 13 });
  const mfcc = summarizeMfccFrames(mfccFrames);
  const bands = aggregateBands(samples, sampleRate, fftSize, hop);
  const time = globalTimeFeatures(samples);
  return {
    sampleRate,
    bands,
    mfccMean: mfcc.mean,
    mfccStd: mfcc.std,
    mfccFrameCount: mfccFrames.length,
    ...time,
  };
}
