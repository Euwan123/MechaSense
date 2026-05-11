import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ScreenShell } from '../components/ScreenShell';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';
import { useLocale } from '../context/LocaleContext';
import { useDiagnosis } from '../context/DiagnosisContext';
import { useLog } from '../context/LogContext';

const SEV = { minor: 'severityMinor', moderate: 'severityModerate', critical: 'severityCritical' };

function timeLabel(ts) {
  return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function HistoryScreen() {
  const { t } = useLocale();
  const { sessions, clearSessions, trendFor } = useDiagnosis();
  const { addLog } = useLog();

  return (
    <ScreenShell edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => {
            clearSessions();
            addLog(t('clearHistory'), 'info');
          }}
          style={({ pressed }) => [styles.tbBtn, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.tbBtnText}>{t('clearHistory')}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {sessions.length === 0 ? (
          <Text style={styles.empty}>{t('historyEmpty')}</Text>
        ) : (
          sessions.map((s, idx) => {
            const tc = s.multiFaults?.find((m) => m.key !== 'normal')?.key || s.primaryKey;
            const tr = tc === 'normal' ? 'none' : trendFor(tc);
            const trLab =
              tr === 'worsening'
                ? t('trendWorsening')
                : tr === 'improving'
                  ? t('trendImproving')
                  : tr === 'stable'
                    ? t('trendStable')
                    : t('trendNone');
            return (
              <Animated.View
                key={s.id}
                entering={FadeInDown.delay(Math.min(idx * 45, 400)).springify()}
                style={[styles.card, shadow.card]}
              >
                <Text style={styles.time}>{timeLabel(s.ts)}</Text>
                <Text style={styles.src}>{s.source === 'upload' ? 'WAV' : 'MIC'}</Text>
                <Text style={[styles.main, s.primaryKey !== 'normal' && styles.mainFault]}>
                  {t(`classes.${s.primaryKey}`)}
                </Text>
                <Text style={styles.meta}>
                  {Math.round(s.primaryProb * 100)}% ·{' '}
                  {s.uncertain ? t('uncertainTitle') : t(SEV[s.severity] || 'severityMinor')}
                </Text>
                <Text style={styles.trend}>
                  {t('trendTitle')}: {trLab}
                </Text>
                {s.multiFaults?.filter((m) => m.key !== s.primaryKey).length ? (
                  <View style={styles.multi}>
                    {s.multiFaults
                      .filter((m) => m.key !== s.primaryKey)
                      .slice(0, 3)
                      .map((m) => (
                        <Text key={m.key} style={styles.multiLine}>
                          {t(`classes.${m.key}`)} {Math.round(m.p * 100)}%
                        </Text>
                      ))}
                  </View>
                ) : null}
              </Animated.View>
            );
          })
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: space.xl, paddingBottom: space.sm },
  tbBtn: {
    alignSelf: 'flex-start',
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface2,
  },
  tbBtnText: { color: colors.text, fontSize: font.micro, letterSpacing: 2, fontWeight: '800' },
  scroll: { paddingHorizontal: space.xl, paddingBottom: 48 },
  empty: { color: colors.muted, fontSize: font.body, marginTop: space.lg },
  card: {
    padding: space.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.md,
  },
  time: { color: colors.muted, fontSize: font.micro, marginBottom: 2 },
  src: { color: colors.accent, fontSize: font.micro, fontWeight: '800', marginBottom: space.sm },
  main: { color: colors.safe, fontSize: font.title, fontWeight: '900' },
  mainFault: { color: colors.danger },
  meta: { color: colors.textDim, fontSize: font.small, marginTop: 4 },
  trend: { color: colors.accentAlt, fontSize: font.small, marginTop: space.sm, fontWeight: '700' },
  multi: { marginTop: space.sm },
  multiLine: { color: colors.textDim, fontSize: font.micro },
});
