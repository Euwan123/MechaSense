import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLASS_ORDER } from '../ml/labels';

const KEY = 'mechasense_sessions_v2';

const DiagnosisContext = createContext(null);

function avg(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export function DiagnosisProvider({ children }) {
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSessions(parsed);
        }
      } catch {
        setSessions([]);
      }
    })();
  }, []);

  const addSession = useCallback(async (snap) => {
    const row = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ts: Date.now(),
      ...snap,
    };
    setSessions((prev) => {
      const next = [row, ...prev].slice(0, 120);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearSessions = useCallback(async () => {
    await AsyncStorage.removeItem(KEY);
    setSessions([]);
  }, []);

  const trendFor = useCallback(
    (classKey) => {
      const hits = sessions.filter(
        (s) =>
          s.primaryKey === classKey ||
          (Array.isArray(s.multiFaults) && s.multiFaults.some((m) => m.key === classKey))
      );
      if (hits.length < 3) return 'none';
      const probs = (h) => (h.probsByKey && h.probsByKey[classKey]) || 0;
      const recent = hits.slice(0, 3).map(probs);
      const older = hits.slice(3, 6).map(probs);
      if (!older.length) return 'none';
      const a = avg(recent);
      const b = avg(older);
      if (a > b + 0.04) return 'worsening';
      if (a < b - 0.04) return 'improving';
      return 'stable';
    },
    [sessions]
  );

  const value = useMemo(
    () => ({ sessions, addSession, clearSessions, trendFor }),
    [sessions, addSession, clearSessions, trendFor]
  );

  return <DiagnosisContext.Provider value={value}>{children}</DiagnosisContext.Provider>;
}

export function useDiagnosis() {
  const ctx = useContext(DiagnosisContext);
  if (!ctx) throw new Error('useDiagnosis');
  return ctx;
}

export function probsToMap(probs) {
  const o = {};
  CLASS_ORDER.forEach((k, i) => {
    o[k] = probs[i];
  });
  return o;
}
