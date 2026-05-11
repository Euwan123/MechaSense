import {
  magnitudeSpectrumReal,
  createMelFilterBank,
  applyMelFilterBank,
  dctII,
} from './fftSpectrum';

const PRE_EMPH = 0.97;

function preEmphasis(samples) {
  const y = new Float32Array(samples.length);
  y[0] = samples[0];
  for (let i = 1; i < samples.length; i++) {
    y[i] = samples[i] - PRE_EMPH * samples[i - 1];
  }
  return y;
}

/**
 * MFCC frames: 13 coefficients per frame (standard MFCC-13).
 * @param {Float32Array} samples mono, ~-1..1
 * @param {number} sampleRate
 * @param {{ fftSize?: number, hop?: number, nMels?: number, nMfcc?: number }} opts
 */
export function computeMfccFrames(samples, sampleRate, opts = {}) {
  const fftSize = opts.fftSize ?? 512;
  const hop = opts.hop ?? 160;
  const nMels = opts.nMels ?? 26;
  const nMfcc = opts.nMfcc ?? 13;
  const fMin = 0;
  const fMax = sampleRate / 2;
  const melFilters = createMelFilterBank(fftSize, sampleRate, nMels, fMin, fMax);
  const x = preEmphasis(samples);
  const frames = [];
  for (let start = 0; start + fftSize <= x.length; start += hop) {
    const frame = x.subarray(start, start + fftSize);
    const mag = magnitudeSpectrumReal(frame, fftSize);
    const power = new Float32Array(mag.length);
    for (let i = 0; i < mag.length; i++) power[i] = mag[i] * mag[i] + 1e-12;
    const melE = applyMelFilterBank(power, melFilters);
    const logMel = new Float32Array(melE.length);
    for (let i = 0; i < melE.length; i++) {
      logMel[i] = Math.log(Math.max(melE[i], 1e-10));
    }
    frames.push(dctII(logMel, nMfcc));
  }
  return frames;
}

export function summarizeMfccFrames(frames) {
  if (!frames.length) {
    return { mean: new Float32Array(13), std: new Float32Array(13) };
  }
  const dim = frames[0].length;
  const mean = new Float32Array(dim);
  for (const f of frames) {
    for (let i = 0; i < dim; i++) mean[i] += f[i];
  }
  for (let i = 0; i < dim; i++) mean[i] /= frames.length;
  const std = new Float32Array(dim);
  for (const f of frames) {
    for (let i = 0; i < dim; i++) {
      const d = f[i] - mean[i];
      std[i] += d * d;
    }
  }
  for (let i = 0; i < dim; i++) {
    std[i] = Math.sqrt(std[i] / frames.length);
  }
  return { mean, std };
}
