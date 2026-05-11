/**
 * Minimal WAV (PCM 16-bit LE) decoder → mono Float32Array -1..1
 * @param {Uint8Array} buf
 * @returns {{ samples: Float32Array, sampleRate: number } | null}
 */
export function decodeWavPcm16(buf) {
  if (buf.length < 44) return null;
  if (buf[0] !== 0x52 || buf[1] !== 0x49 || buf[2] !== 0x46 || buf[3] !== 0x46) return null;
  if (buf[8] !== 0x57 || buf[9] !== 0x41 || buf[10] !== 0x56 || buf[11] !== 0x45) return null;
  let o = 12;
  let fmtChunk = null;
  let dataOffset = -1;
  let dataSize = 0;
  while (o + 8 <= buf.length) {
    const id = String.fromCharCode(buf[o], buf[o + 1], buf[o + 2], buf[o + 3]);
    const size = buf[o + 4] | (buf[o + 5] << 8) | (buf[o + 6] << 16) | (buf[o + 7] << 24);
    const start = o + 8;
    if (id === 'fmt ') {
      fmtChunk = buf.subarray(start, start + size);
    } else if (id === 'data') {
      dataOffset = start;
      dataSize = size;
      break;
    }
    o = start + size + (size & 1);
  }
  if (!fmtChunk || dataOffset < 0 || dataSize < 2) return null;
  const audioFormat = fmtChunk[0] | (fmtChunk[1] << 8);
  if (audioFormat !== 1) return null;
  const numChannels = fmtChunk[2] | (fmtChunk[3] << 8);
  const sampleRate = fmtChunk[4] | (fmtChunk[5] << 8) | (fmtChunk[6] << 16) | (fmtChunk[7] << 24);
  const bitsPerSample = fmtChunk[14] | (fmtChunk[15] << 8);
  if (bitsPerSample !== 16) return null;
  const bytesPerFrame = numChannels * 2;
  const nFrames = Math.floor(dataSize / bytesPerFrame);
  const samples = new Float32Array(nFrames);
  let p = dataOffset;
  for (let i = 0; i < nFrames; i++) {
    let s = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const lo = buf[p++];
      const hi = buf[p++];
      let v = lo | (hi << 16);
      if (v & 0x8000) v |= 0xffff0000;
      s += v;
    }
    samples[i] = s / numChannels / 32768;
  }
  return { samples, sampleRate };
}
