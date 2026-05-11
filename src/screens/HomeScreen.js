import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { ScreenShell } from '../components/ScreenShell';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';
import { useLocale } from '../context/LocaleContext';
import { useDiagnosis } from '../context/DiagnosisContext';

export function HomeScreen({ navigation }) {
  const { t } = useLocale();
  const { sessions } = useDiagnosis();
  const last = sessions[0]?.ts;
  const days = last ? Math.max(0, Math.floor((Date.now() - last) / 86400000)) : null;

  return (
    <ScreenShell edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn.duration(500)}>
          <Text style={styles.brand}>MECHASENSE</Text>
          <Text style={styles.tag}>{t('tagline')}</Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(80).springify()} style={[styles.heroCard, shadow.card]}>
          <Text style={styles.body}>{t('homeIntro')}</Text>
          <Text style={styles.pipeline}>{t('pipelineNote')}</Text>
          <View style={styles.divider} />
          <Text style={styles.maintLabel}>{t('maintenanceTitle')}</Text>
          <Text style={styles.maintVal}>
            {days === null ? t('maintenanceNever') : `${days} ${t('maintenanceDays')}`}
          </Text>
        </Animated.View>
        <View style={styles.grid}>
          {[
            { key: 'Listen', label: t('navListen'), icon: '◉', accent: true },
            { key: 'Upload', label: t('navUpload'), icon: '▣' },
            { key: 'History', label: t('navHistory'), icon: '◈' },
            { key: 'Settings', label: t('navSettings'), icon: '⚙' },
          ].map((item, idx) => (
            <Animated.View key={item.key} entering={FadeInDown.delay(140 + idx * 70).springify()} style={styles.tileWrap}>
              <Pressable
                onPress={() => navigation.navigate(item.key)}
                style={({ pressed }) => [
                  styles.tile,
                  item.accent && styles.tileAccent,
                  pressed && { transform: [{ scale: 0.98 }] },
                ]}
              >
                <Text style={[styles.tileIcon, item.accent && styles.tileIconInv]}>{item.icon}</Text>
                <Text style={[styles.tileText, item.accent && styles.tileTextInv]}>{item.label}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
        <Text style={styles.footer}>Mapúa Malayan Colleges Mindanao · Expo SDK 54</Text>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, paddingBottom: 40 },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 6,
    color: colors.accent,
    marginBottom: space.sm,
  },
  tag: { fontSize: font.small, color: colors.textDim, marginBottom: space.lg },
  heroCard: {
    padding: space.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.lg,
  },
  body: { fontSize: font.body, color: colors.text, lineHeight: 24 },
  pipeline: { fontSize: font.small, color: colors.accentAlt, lineHeight: 20, marginTop: space.md },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: space.lg,
  },
  maintLabel: { color: colors.muted, fontSize: font.micro, letterSpacing: 2, textTransform: 'uppercase' },
  maintVal: { color: colors.gold, fontSize: font.body, fontWeight: '800', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tileWrap: { width: '47%', flexGrow: 1 },
  tile: {
    paddingVertical: space.xl,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: space.sm,
  },
  tileAccent: {
    backgroundColor: colors.accentHot,
    borderColor: 'transparent',
  },
  tileIcon: { fontSize: 22, color: colors.accent },
  tileIconInv: { color: '#031018' },
  tileText: { fontSize: font.small, fontWeight: '800', letterSpacing: 1, color: colors.text },
  tileTextInv: { color: '#031018' },
  footer: { marginTop: space.xxl, fontSize: font.micro, color: colors.muted, textAlign: 'center' },
});
