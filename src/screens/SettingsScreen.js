import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScreenShell } from '../components/ScreenShell';
import { colors } from '../theme/colors';
import { radii, space, font, shadow } from '../theme/tokens';
import { useLocale } from '../context/LocaleContext';
import { LANG } from '../i18n/locales';

const FLEET = 'mechasense_fleet_url';

export function SettingsScreen() {
  const { t, lang, setLang, voiceOn, setVoiceOn } = useLocale();
  const [fleet, setFleet] = useState('');

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem(FLEET);
      if (u) setFleet(u);
    })();
  }, []);

  const saveFleet = async () => {
    await AsyncStorage.setItem(FLEET, fleet.trim());
    Alert.alert(t('appTitle'), t('fleetSaved'));
  };

  const openFleet = async () => {
    const u = fleet.trim();
    if (!u) return;
    try {
      await Linking.openURL(u);
    } catch {
      Alert.alert(t('appTitle'), t('fleetPlaceholder'));
    }
  };

  return (
    <ScreenShell edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.springify()} style={[styles.card, shadow.card]}>
          <Text style={styles.title}>{t('languageTitle')}</Text>
          <View style={styles.row}>
            {[
              { code: LANG.EN, label: t('langEnglish') },
              { code: LANG.FIL, label: t('langFilipino') },
              { code: LANG.CEB, label: t('langBisaya') },
            ].map((item) => (
              <Pressable
                key={item.code}
                onPress={() => setLang(item.code)}
                style={[
                  styles.chip,
                  lang === item.code && styles.chipOn,
                ]}
              >
                <Text style={[styles.chipTxt, lang === item.code && styles.chipTxtOn]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60).springify()} style={[styles.card, shadow.card]}>
          <Text style={styles.title}>{t('voiceTitle')}</Text>
          <View style={styles.row}>
            <Pressable
              onPress={() => setVoiceOn(true)}
              style={[styles.chip, voiceOn && styles.chipOn]}
            >
              <Text style={[styles.chipTxt, voiceOn && styles.chipTxtOn]}>{t('voiceOn')}</Text>
            </Pressable>
            <Pressable
              onPress={() => setVoiceOn(false)}
              style={[styles.chip, !voiceOn && styles.chipOn]}
            >
              <Text style={[styles.chipTxt, !voiceOn && styles.chipTxtOn]}>{t('voiceOff')}</Text>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={[styles.card, shadow.card]}>
          <Text style={styles.title}>{t('fleetTitle')}</Text>
          <TextInput
            value={fleet}
            onChangeText={setFleet}
            placeholder={t('fleetPlaceholder')}
            placeholderTextColor={colors.muted}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View style={styles.row}>
            <Pressable onPress={saveFleet} style={[styles.mini, styles.miniGhost]}>
              <Text style={styles.miniTxt}>{t('fleetSave')}</Text>
            </Pressable>
            <Pressable onPress={openFleet} style={[styles.mini, styles.miniSolid]}>
              <Text style={[styles.miniTxt, { color: '#031018' }]}>{t('fleetOpen')}</Text>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140).springify()} style={[styles.card, shadow.card]}>
          <Text style={styles.title}>{t('obdTitle')}</Text>
          <Text style={styles.body}>{t('obdBody')}</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(180).springify()} style={[styles.card, shadow.card]}>
          <Text style={styles.title}>{t('federatedTitle')}</Text>
          <Text style={styles.body}>{t('federatedBody')}</Text>
        </Animated.View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, paddingBottom: 48 },
  card: {
    padding: space.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.lg,
  },
  title: {
    color: colors.text,
    fontSize: font.body,
    fontWeight: '800',
    marginBottom: space.md,
    letterSpacing: 0.5,
  },
  body: { color: colors.textDim, fontSize: font.small, lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    paddingVertical: space.sm + 2,
    paddingHorizontal: space.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
  },
  chipOn: { borderColor: colors.accentHot, backgroundColor: 'rgba(56,189,248,0.12)' },
  chipTxt: { color: colors.textDim, fontSize: font.small, fontWeight: '700' },
  chipTxtOn: { color: colors.accent },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: space.md,
    color: colors.text,
    marginBottom: space.md,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  mini: {
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radii.md,
  },
  miniGhost: { borderWidth: 1, borderColor: colors.border },
  miniSolid: { backgroundColor: colors.accentHot },
  miniTxt: { color: colors.text, fontWeight: '800', fontSize: font.micro, letterSpacing: 1 },
});
