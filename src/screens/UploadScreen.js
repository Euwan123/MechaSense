import { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decodeWavPcm16 } from '../audio/wavDecode';
import { runAudioPipeline } from '../audio/pipeline';
import { classifyFromPipeline } from '../ml/offlineClassifier';
import { enrichDiagnosis } from '../ml/diagnosticsEngine';
import { BandBars } from '../components/BandBars';
import { ScreenShell } from '../components/ScreenShell';
import { PulseButton } from '../components/PulseButton';
import { DiagnosisPanel } from '../components/DiagnosisPanel';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';
import { useLocale } from '../context/LocaleContext';
import { useLog } from '../context/LogContext';
import { useDiagnosis, probsToMap } from '../context/DiagnosisContext';

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function UploadScreen() {
  const { t, speak, voiceOn } = useLocale();
  const { addLog } = useLog();
  const { addSession, trendFor } = useDiagnosis();
  const [busy, setBusy] = useState(false);
  const [bands, setBands] = useState(null);
  const [classResult, setClassResult] = useState(null);
  const [enriched, setEnriched] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!voiceOn || !classResult || !enriched) return;
    const sev = t(
      enriched.severity === 'critical'
        ? 'severityCritical'
        : enriched.severity === 'moderate'
          ? 'severityModerate'
          : 'severityMinor'
    );
    const line = [
      enriched.uncertain ? t('uncertainTitle') + '.' : '',
      t(`classes.${enriched.primaryKey}`),
      sev,
      `${Math.round(enriched.primaryProb * 100)}%`,
    ]
      .filter(Boolean)
      .join(' ');
    speak(line);
  }, [classResult, enriched, speak, voiceOn, t]);

  const analyzeBuffer = useCallback(async (samples, sampleRate, label) => {
      try {
        const pipe = runAudioPipeline(samples, sampleRate);
        const cls = classifyFromPipeline(pipe);
        const en = enrichDiagnosis(cls, pipe);
        setBands(Array.from(pipe.bands));
        setClassResult(cls);
        setEnriched(en);
        await addSession({
          source: 'upload',
          primaryKey: en.primaryKey,
          primaryProb: en.primaryProb,
          uncertain: en.uncertain,
          severity: en.severity,
          multiFaults: en.multiFaults,
          probsByKey: probsToMap(cls.probs),
          rms: pipe.rms,
        });
        addLog(`${label} · ${t(`classes.${cls.classKey}`)}`, 'info');
      } catch (e) {
        const msg = e?.message || String(e);
        setErrorMsg(msg);
        addLog(msg, 'fault');
      }
  }, [addLog, addSession, t]);

  const pickWav = async () => {
    setErrorMsg(null);
    setClassResult(null);
    setEnriched(null);
    setBands(null);
    setBusy(true);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled) {
        setBusy(false);
        return;
      }
      const asset = res.assets[0];
      const name = asset.name || '';
      if (!/\.wav$/i.test(name)) {
        Alert.alert(t('appTitle'), t('wavOnly'));
        addLog(name, 'info');
        setBusy(false);
        return;
      }
      const b64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const bytes = base64ToUint8Array(b64);
      const decoded = decodeWavPcm16(bytes);
      if (!decoded) throw new Error(t('readError'));
      await analyzeBuffer(decoded.samples, decoded.sampleRate, name);
    } catch (e) {
      const msg = e?.message || String(e);
      setErrorMsg(msg);
      addLog(msg, 'fault');
    } finally {
      setBusy(false);
    }
  };

  let trendKey = 'none';
  if (enriched) {
    const tc = enriched.multiFaults.find((m) => m.key !== 'normal')?.key || enriched.primaryKey;
    trendKey = tc === 'normal' ? 'none' : trendFor(tc);
  }

  return (
    <ScreenShell edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.springify()}>
          <Text style={styles.hint}>{t('uploadHint')}</Text>
        </Animated.View>
        <PulseButton label={t('pickFile')} onPress={pickWav} disabled={busy} loading={busy} variant="secondary" />
        {errorMsg ? <Text style={styles.err}>{errorMsg}</Text> : null}
        {bands ? (
          <Animated.View entering={FadeInDown.delay(50).springify()} style={[styles.card, shadow.card]}>
            <Text style={styles.cardTitle}>{t('fftBands')}</Text>
            <BandBars values={bands} />
          </Animated.View>
        ) : null}
        {enriched && classResult ? <DiagnosisPanel enriched={enriched} t={t} trendKey={trendKey} /> : null}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, paddingBottom: 48 },
  hint: { color: colors.textDim, fontSize: font.body, lineHeight: 24, marginBottom: space.lg },
  err: { color: colors.danger, marginTop: space.md, fontSize: font.small },
  card: {
    marginTop: space.lg,
    padding: space.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { color: colors.muted, fontSize: font.micro, letterSpacing: 2, marginBottom: space.sm },
});
