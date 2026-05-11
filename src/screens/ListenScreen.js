import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  useAudioRecorder,
  useAudioRecorderState,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { MECHASENSE_RECORD_OPTIONS } from '../audio/recordOptions';
import { runAudioPipeline } from '../audio/pipeline';
import { classifyFromPipeline } from '../ml/offlineClassifier';
import { enrichDiagnosis } from '../ml/diagnosticsEngine';
import { PcmExtractor } from '../components/PcmExtractor';
import { BandBars } from '../components/BandBars';
import { AudioLevelTracker } from '../components/AudioLevelTracker';
import { ScreenShell } from '../components/ScreenShell';
import { PulseButton } from '../components/PulseButton';
import { DiagnosisPanel } from '../components/DiagnosisPanel';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';
import { useLocale } from '../context/LocaleContext';
import { useLog } from '../context/LogContext';
import { useDiagnosis, probsToMap } from '../context/DiagnosisContext';

function waitForRecordingStop(recorder, timeoutMs = 8000) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const id = setInterval(() => {
      if (!recorder.isRecording || Date.now() - t0 > timeoutMs) {
        clearInterval(id);
        resolve();
      }
    }, 50);
  });
}

export function ListenScreen() {
  const { t, speak, voiceOn } = useLocale();
  const { addLog } = useLog();
  const { addSession, trendFor } = useDiagnosis();
  const recorder = useAudioRecorder(MECHASENSE_RECORD_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 80);

  const [permOk, setPermOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [extractUri, setExtractUri] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [bands, setBands] = useState(null);
  const [classResult, setClassResult] = useState(null);
  const [enriched, setEnriched] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    (async () => {
      const perm = await requestRecordingPermissionsAsync();
      setPermOk(perm.granted);
      if (!perm.granted) Alert.alert(t('appTitle'), t('permissionMic'));
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    })();
  }, [t]);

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

  const onPcmDone = useCallback(
    async (samples, sr) => {
      setExtractUri(null);
      setAnalyzing(true);
      setErrorMsg(null);
      try {
        const pipe = runAudioPipeline(samples, sr);
        const cls = classifyFromPipeline(pipe);
        const en = enrichDiagnosis(cls, pipe);
        setBands(Array.from(pipe.bands));
        setClassResult(cls);
        setEnriched(en);
        await addSession({
          source: 'listen',
          primaryKey: en.primaryKey,
          primaryProb: en.primaryProb,
          uncertain: en.uncertain,
          severity: en.severity,
          multiFaults: en.multiFaults,
          probsByKey: probsToMap(cls.probs),
          rms: pipe.rms,
        });
        addLog(`${t(`classes.${cls.classKey}`)} · ${Math.round(cls.probs[cls.classIndex] * 100)}%`, cls.classKey === 'normal' ? 'normal' : 'fault');
      } catch (e) {
        const msg = e?.message || String(e);
        setErrorMsg(msg);
        addLog(msg, 'fault');
      } finally {
        setAnalyzing(false);
      }
    },
    [addLog, addSession, t]
  );

  const onPcmError = useCallback(
    (e) => {
      setExtractUri(null);
      setAnalyzing(false);
      const code = e?.message;
      let msg = code === 'SAMPLING_UNSUPPORTED' ? t('samplingUnsupported') : String(code || e);
      if (code === 'PCM_TOO_SHORT') msg = t('listenShort');
      setErrorMsg(msg);
      addLog(msg, 'fault');
    },
    [addLog, t]
  );

  const startCapture = async () => {
    if (!permOk) {
      Alert.alert(t('appTitle'), t('permissionMic'));
      return;
    }
    setErrorMsg(null);
    setClassResult(null);
    setEnriched(null);
    setBands(null);
    setBusy(true);
    try {
      await recorder.prepareToRecordAsync();
      recorder.record({ forDuration: 2.5 });
      await waitForRecordingStop(recorder);
      const u = recorder.uri;
      if (!u) throw new Error('uri');
      addLog(t('decoding'), 'info');
      setExtractUri(u);
    } catch (e) {
      const msg = e?.message || String(e);
      setErrorMsg(msg);
      addLog(msg, 'fault');
    } finally {
      setBusy(false);
    }
  };

  const meter = recorderState.metering;
  const decoding = !!extractUri;
  let trendKey = 'none';
  if (enriched) {
    const tc = enriched.multiFaults.find((m) => m.key !== 'normal')?.key || enriched.primaryKey;
    trendKey = tc === 'normal' ? 'none' : trendFor(tc);
  }

  return (
    <ScreenShell edges={['top', 'left', 'right', 'bottom']}>
      {extractUri ? <PcmExtractor uri={extractUri} onDone={onPcmDone} onError={onPcmError} /> : null}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.springify()}>
          <Text style={styles.hint}>{t('listenHint')}</Text>
        </Animated.View>
        <AudioLevelTracker
          metering={meter}
          isRecording={recorderState.isRecording}
          tick={recorderState.durationMillis}
          t={t}
        />
        <PulseButton
          label={recorderState.isRecording ? t('listenBusy') : t('listenButton')}
          onPress={startCapture}
          disabled={!permOk || busy || analyzing || decoding || recorderState.isRecording}
          loading={busy || analyzing || decoding}
          subtlePulse={permOk && !busy && !analyzing && !decoding && !recorderState.isRecording}
        />
        {decoding || analyzing ? (
          <Text style={styles.sub}>{decoding ? t('decoding') : t('analyzing')}</Text>
        ) : null}
        {errorMsg ? <Text style={styles.err}>{errorMsg}</Text> : null}
        {bands ? (
          <Animated.View entering={FadeInDown.delay(60).springify()} style={[styles.card, shadow.card]}>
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
  sub: { color: colors.muted, textAlign: 'center', marginTop: space.md, fontSize: font.small },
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
