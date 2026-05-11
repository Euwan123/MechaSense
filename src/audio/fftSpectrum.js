import FFT from 'fft.js';
import { hamming, applyWindow } from './window';

const fftCache = new Map();

function getFft(fftSize) {
  if (!fftCache.has(fftSize)) {
    fftCache.set(fftSize, new FFT(fftSize));
  }
  return fftCache.get(fftSize);
}

/** Single-sided magnitude spectrum (linear), length fftSize/2 */
export function magnitudeSpectrumReal(frame, fftSize) {
  const fft = getFft(fftSize);
  const win = hamming(fftSize);
  const f = new Float32Array(fftSize);
  const len = Math.min(frame.length, fftSize);
  for (let i = 0; i < len; i++) f[i] = frame[i];
  const windowed = applyWindow(f, win);
  const complexIn = fft.toComplexArray(Array.from(windowed));
  const complexOut = fft.createComplexArray();
  fft.transform(complexOut, complexIn);
  const half = fftSize / 2;
  const mag = new Float32Array(half);
  for (let k = 0; k < half; k++) {
    const re = complexOut[2 * k];
    const im = complexOut[2 * k + 1];
    mag[k] = Math.hypot(re, im);
  }
  return mag;
}

export function hzToMel(hz) {
  return 2595 * Math.log10(1 + hz / 700);
}

export function melToHz(mel) {
  return 700 * (Math.pow(10, mel / 2595) - 1);
}

/** @returns {Float32Array[]} each row sums ~1 for a flat white spectrum */
export function createMelFilterBank(fftSize, sampleRate, nMels, fMin, fMax) {
  const nBins = fftSize / 2;
  const df = sampleRate / fftSize;
  const mLow = hzToMel(fMin);
  const mHigh = hzToMel(fMax);
  const mPoints = new Float32Array(nMels + 2);
  for (let i = 0; i < nMels + 2; i++) {
    const m = mLow + ((mHigh - mLow) * i) / (nMels + 1);
    mPoints[i] = melToHz(m);
  }
  const binEdges = new Int32Array(nMels + 2);
  for (let i = 0; i < nMels + 2; i++) {
    binEdges[i] = Math.floor(mPoints[i] / df);
    if (binEdges[i] < 0) binEdges[i] = 0;
    if (binEdges[i] > nBins - 1) binEdges[i] = nBins - 1;
  }
  const filters = [];
  for (let m = 0; m < nMels; m++) {
    const f = new Float32Array(nBins);
    const start = binEdges[m];
    const peak = binEdges[m + 1];
    const end = binEdges[m + 2];
    if (peak <= start || end <= peak) {
      filters.push(f);
      continue;
    }
    for (let k = start; k < peak; k++) {
      f[k] = (k - start) / (peak - start);
    }
    for (let k = peak; k < end; k++) {
      f[k] = (end - k) / (end - peak);
    }
    const s = f.reduce((a, v) => a + v, 0) || 1;
    for (let k = 0; k < nBins; k++) f[k] /= s;
    filters.push(f);
  }
  return filters;
}

export function applyMelFilterBank(powerSpectrum, melFilters) {
  const out = new Float32Array(melFilters.length);
  for (let m = 0; m < melFilters.length; m++) {
    const row = melFilters[m];
    let sum = 0;
    for (let k = 0; k < row.length; k++) {
      sum += powerSpectrum[k] * row[k];
    }
    out[m] = sum;
  }
  return out;
}

export function dctII(logMel, numCoeffs) {
  const M = logMel.length;
  const coeffs = new Float32Array(numCoeffs);
  for (let n = 0; n < numCoeffs; n++) {
    let s = 0;
    for (let m = 0; m < M; m++) {
      s += logMel[m] * Math.cos((Math.PI * n * (m + 0.5)) / M);
    }
    coeffs[n] = s;
  }
  return coeffs;
}
