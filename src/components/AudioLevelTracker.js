import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';

const HISTORY = 52;
const DB_FLOOR = -72;
const DB_CEIL = -4;

function meteringToUnit(meter) {
  if (typeof meter !== 'number' || !Number.isFinite(meter)) return 0;
  const t = (meter - DB_FLOOR) / (DB_CEIL - DB_FLOOR);
  return Math.min(1, Math.max(0, t));
}

export function AudioLevelTracker({ metering, isRecording, tick, t }) {
  const [history, setHistory] = useState(() => Array(HISTORY).fill(0));
  const [smoothed, setSmoothed] = useState(0);
  const [peakHold, setPeakHold] = useState(0);
  const [beat, setBeat] = useState(false);
  const lastU = useRef(0);
  const beatTimer = useRef(null);

  const pushBeat = useCallback(() => {
    if (beatTimer.current) clearTimeout(beatTimer.current);
    setBeat(true);
    beatTimer.current = setTimeout(() => {
      setBeat(false);
      beatTimer.current = null;
    }, 100);
  }, []);

  useEffect(() => {
    return () => {
      if (beatTimer.current) clearTimeout(beatTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!isRecording) {
      setHistory(Array(HISTORY).fill(0));
      setSmoothed(0);
      setPeakHold(0);
      lastU.current = 0;
      return;
    }
    const u = meteringToUnit(metering);
    setHistory((h) => {
      const n = h.slice(1);
      n.push(u);
      return n;
    });
    setSmoothed((s) => s * 0.5 + u * 0.5);
    setPeakHold((p) => Math.max(u, p * 0.992));
    const rise = u - lastU.current;
    lastU.current = u;
    if (rise > 0.1 && u > 0.12) pushBeat();
  }, [metering, isRecording, tick, pushBeat]);

  const dbLabel =
    isRecording && typeof metering === 'number' && Number.isFinite(metering)
      ? `${Math.round(metering)} dBFS`
      : '—';

  return (
    <View style={[styles.card, shadow.card]}>
      <View style={styles.head}>
        <Text style={styles.title}>{t('liveMeterTitle')}</Text>
        <Text style={[styles.beat, beat && styles.beatOn]}>{beat ? '●' : '○'}</Text>
      </View>
      <Text style={styles.hint}>{isRecording ? t('liveMeterHint') : t('liveMeterIdle')}</Text>
      <View style={styles.scopeRow} accessibilityLabel={t('liveMeterTitle')}>
        {history.map((v, i) => {
          const h = 6 + v * 26;
          const warm = i > HISTORY - 8 ? 1 : 0;
          return (
            <View key={i} style={styles.scopeBin}>
              <View
                style={[
                  styles.scopeFill,
                  {
                    height: h,
                    opacity: 0.35 + v * 0.65,
                    backgroundColor: warm ? colors.accentHot : colors.accent,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.vuTrack}>
        <View style={[styles.vuFill, { width: `${Math.round(smoothed * 100)}%` }]} />
        <View style={[styles.peak, { left: `${Math.round(peakHold * 100)}%` }]} />
      </View>
      <View style={styles.foot}>
        <Text style={styles.peakCap}>{t('liveMeterPeak')}</Text>
        <Text style={styles.db}>{dbLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: space.lg,
    padding: space.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space.xs,
  },
  title: { color: colors.muted, fontSize: font.micro, letterSpacing: 2, textTransform: 'uppercase' },
  beat: { fontSize: 14, color: colors.border },
  beatOn: { color: colors.accentHot },
  hint: { color: colors.textDim, fontSize: font.small, marginBottom: space.md, lineHeight: 20 },
  scopeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 34,
    gap: 1,
    marginBottom: space.md,
  },
  scopeBin: { flex: 1, height: 34, justifyContent: 'flex-end' },
  scopeFill: {
    width: '100%',
    borderRadius: 2,
    minHeight: 2,
  },
  vuTrack: {
    height: 14,
    borderRadius: radii.md,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  vuFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.accentHot,
    borderTopLeftRadius: radii.md,
    borderBottomLeftRadius: radii.md,
  },
  peak: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    marginLeft: -2,
    backgroundColor: colors.text,
    borderRadius: 1,
    opacity: 0.95,
  },
  foot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.sm,
  },
  peakCap: { color: colors.muted, fontSize: font.micro, letterSpacing: 1 },
  db: { color: colors.accent, fontSize: font.small, fontWeight: '800' },
});
