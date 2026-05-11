import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';
import { repairCostsPhp } from '../data/repairCosts';
import { mechanicsForFaults } from '../data/mechanics';

const SEV = { minor: 'severityMinor', moderate: 'severityModerate', critical: 'severityCritical' };

function sevColor(s) {
  if (s === 'critical') return colors.danger;
  if (s === 'moderate') return colors.warn;
  return colors.safe;
}

export function DiagnosisPanel({ enriched, t, trendKey }) {
  const pk = enriched.primaryKey;
  const rc = repairCostsPhp[pk] || repairCostsPhp.normal;
  const extras = enriched.multiFaults.filter((m) => m.key !== pk);
  const faultKeys = [pk, ...extras.map((m) => m.key)].filter((k, i, a) => a.indexOf(k) === i);
  const shops = mechanicsForFaults(faultKeys.filter((k) => k !== 'normal'));

  const trendLabel =
    trendKey === 'worsening'
      ? t('trendWorsening')
      : trendKey === 'improving'
        ? t('trendImproving')
        : trendKey === 'stable'
          ? t('trendStable')
          : t('trendNone');

  return (
    <Animated.View entering={FadeInDown.duration(420).springify()} style={[styles.card, shadow.card]}>
      {enriched.uncertain ? (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>{t('uncertainTitle')}</Text>
          <Text style={styles.bannerBody}>{t('uncertainBody')}</Text>
        </View>
      ) : null}

      <Text style={styles.kicker}>{t('resultTitle')}</Text>
      <Text style={[styles.hero, pk !== 'normal' && styles.heroFault]}>{t(`classes.${pk}`)}</Text>
      <Text style={styles.sub}>
        {t('confidenceLabel')}: {Math.round(enriched.primaryProb * 100)}%
      </Text>

      <View style={styles.sevRow}>
        <Text style={styles.kicker}>{t('severityTitle')}</Text>
        <View style={[styles.sevPill, { borderColor: sevColor(enriched.severity) }]}>
          <Text style={[styles.sevTxt, { color: sevColor(enriched.severity) }]}>{t(SEV[enriched.severity] || 'severityMinor')}</Text>
        </View>
      </View>

      {extras.length ? (
        <View style={styles.block}>
          <Text style={styles.kicker}>{t('multiFaultTitle')}</Text>
          {extras.map((m) => (
            <View key={m.key} style={styles.faultRow}>
              <Text style={styles.faultName}>{t(`classes.${m.key}`)}</Text>
              <Text style={styles.faultPct}>{Math.round(m.p * 100)}%</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.block}>
        <Text style={styles.kicker}>{t('trendTitle')}</Text>
        <Text style={styles.trend}>{trendLabel}</Text>
      </View>

      {pk !== 'normal' && rc.max > 0 ? (
        <View style={styles.block}>
          <Text style={styles.kicker}>{t('repairTitle')}</Text>
          <Text style={styles.repair}>
            ₱{rc.min.toLocaleString()} — ₱{rc.max.toLocaleString()}
          </Text>
        </View>
      ) : null}

      <View style={styles.block}>
        <Text style={styles.kicker}>{t('mechanicsTitle')}</Text>
        <Text style={styles.region}>{t('mechanicsRegion')}</Text>
        {shops.length ? (
          shops.slice(0, 4).map((s) => (
            <View key={s.id} style={styles.shop}>
              <Text style={styles.shopName}>{s.name}</Text>
              <Text style={styles.shopCity}>{s.city}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>{t('mechanicsEmpty')}</Text>
        )}
      </View>

      <Text style={styles.note}>{t('modelNoteFallback')}</Text>

      <Pressable
        onPress={() => Alert.alert(t('contributeTitle'), t('contributeBody'), [{ text: t('contributeOk') }])}
        style={({ pressed }) => [styles.linkBtn, pressed && { opacity: 0.85 }]}
      >
        <Text style={styles.linkTxt}>{t('contributeTitle')}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: space.lg,
    padding: space.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  banner: {
    padding: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.warnDim,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
    marginBottom: space.lg,
  },
  bannerTitle: { color: colors.warn, fontWeight: '800', fontSize: font.small, marginBottom: 4 },
  bannerBody: { color: colors.textDim, fontSize: font.small, lineHeight: 18 },
  kicker: {
    color: colors.muted,
    fontSize: font.micro,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  hero: { color: colors.safe, fontSize: font.hero, fontWeight: '900', letterSpacing: 0.5 },
  heroFault: { color: colors.danger },
  sub: { color: colors.textDim, fontSize: font.small, marginTop: 4 },
  sevRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg },
  sevPill: {
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    backgroundColor: colors.surface2,
  },
  sevTxt: { fontWeight: '800', fontSize: font.micro, letterSpacing: 1 },
  block: { marginTop: space.lg },
  faultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  faultName: { color: colors.text, fontSize: font.small, flex: 1 },
  faultPct: { color: colors.accent, fontWeight: '800', fontSize: font.small },
  trend: { color: colors.text, fontSize: font.body, fontWeight: '700' },
  repair: { color: colors.accentAlt, fontSize: font.body, fontWeight: '800' },
  region: { color: colors.textDim, fontSize: font.micro, marginBottom: space.sm },
  shop: {
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  shopName: { color: colors.text, fontWeight: '700', fontSize: font.small },
  shopCity: { color: colors.muted, fontSize: font.micro, marginTop: 2 },
  empty: { color: colors.muted, fontSize: font.small },
  note: { color: colors.muted, fontSize: font.micro, marginTop: space.lg, lineHeight: 16 },
  linkBtn: {
    marginTop: space.md,
    alignSelf: 'flex-start',
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  linkTxt: { color: colors.accent, fontWeight: '800', fontSize: font.micro, letterSpacing: 1 },
});
