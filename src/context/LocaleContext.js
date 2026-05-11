import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { LANG, locales } from '../i18n/locales';

const STORAGE = { lang: 'mechasense_lang', voice: 'mechasense_voice' };

const LocaleContext = createContext(null);

function pickVoiceLang(code) {
  if (code === LANG.FIL || code === LANG.CEB) return 'fil-PH';
  return 'en-US';
}

export function LocaleProvider({ children }) {
  const [lang, setLangState] = useState(LANG.EN);
  const [voiceOn, setVoiceOnState] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [l, v] = await Promise.all([
          AsyncStorage.getItem(STORAGE.lang),
          AsyncStorage.getItem(STORAGE.voice),
        ]);
        if (l === LANG.FIL || l === LANG.CEB || l === LANG.EN) setLangState(l);
        if (v === '0') setVoiceOnState(false);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const setLang = useCallback(async (code) => {
    setLangState(code);
    await AsyncStorage.setItem(STORAGE.lang, code);
  }, []);

  const setVoiceOn = useCallback(async (on) => {
    setVoiceOnState(on);
    await AsyncStorage.setItem(STORAGE.voice, on ? '1' : '0');
  }, []);

  const dict = locales[lang] || locales.en;

  const t = useCallback(
    (key) => {
      if (key.startsWith('classes.')) {
        const k = key.slice('classes.'.length);
        return dict.classes[k] || k;
      }
      return dict[key] ?? locales.en[key] ?? key;
    },
    [dict]
  );

  const speak = useCallback(
    (text) => {
      if (!voiceOn || !text) return;
      Speech.stop();
      Speech.speak(text, { language: pickVoiceLang(lang), rate: 0.95, pitch: 1 });
    },
    [voiceOn, lang]
  );

  const value = useMemo(
    () => ({ lang, setLang, voiceOn, setVoiceOn, t, speak, ready }),
    [lang, setLang, voiceOn, setVoiceOn, t, speak, ready]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale');
  return ctx;
}
