import { useCallback, useEffect, useRef } from 'react';
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioSampleListener,
} from 'expo-audio';

const ASSUMED_SR = 44100;

export function PcmExtractor({ uri, onDone, onError }) {
  const player = useAudioPlayer(uri ? { uri } : null, { updateInterval: 40 });
  const status = useAudioPlayerStatus(player);
  const bufferRef = useRef([]);
  const startedRef = useRef(false);
  const finishedRef = useRef(false);

  useAudioSampleListener(
    player,
    useCallback((sample) => {
      const c0 = sample.channels[0]?.frames;
      if (!c0 || finishedRef.current) return;
      const c1 = sample.channels[1]?.frames;
      for (let i = 0; i < c0.length; i++) {
        let v = c0[i];
        if (c1 && c1.length === c0.length) {
          v = (v + c1[i]) * 0.5;
        }
        bufferRef.current.push(v);
      }
    }, [player])
  );

  useEffect(() => {
    startedRef.current = false;
    finishedRef.current = false;
    bufferRef.current = [];
  }, [uri]);

  useEffect(() => {
    if (!uri || !status.isLoaded || startedRef.current || finishedRef.current) return;
    if (!player.isAudioSamplingSupported) {
      finishedRef.current = true;
      onError(new Error('SAMPLING_UNSUPPORTED'));
      return;
    }
    startedRef.current = true;
    bufferRef.current = [];
    player.volume = 0;
    try {
      player.play();
    } catch (e) {
      finishedRef.current = true;
      onError(e);
    }
  }, [uri, status.isLoaded, player, onError]);

  useEffect(() => {
    if (!startedRef.current || finishedRef.current) return;
    const done =
      status.didJustFinish ||
      (status.isLoaded && status.duration > 0 && status.currentTime >= status.duration - 0.04);
    if (!done) return;
    finishedRef.current = true;
    const arr = bufferRef.current;
    bufferRef.current = [];
    const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = arr[i];
    try {
      player.pause();
    } catch {}
    setTimeout(() => {
      if (out.length < 256) {
        onError(new Error('PCM_TOO_SHORT'));
        return;
      }
      onDone(out, ASSUMED_SR);
    }, 120);
  }, [
    status.didJustFinish,
    status.currentTime,
    status.duration,
    status.isLoaded,
    onDone,
    onError,
    player,
  ]);

  return null;
}
