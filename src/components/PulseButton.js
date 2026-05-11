import { useEffect } from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { radii, font, space, shadow } from '../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PulseButton({
  label,
  onPress,
  disabled,
  loading,
  variant = 'primary',
  subtlePulse = false,
}) {
  const scale = useSharedValue(1);
  const glow = useSharedValue(0);

  useEffect(() => {
    if (disabled || loading || !subtlePulse) {
      glow.value = withTiming(0, { duration: 200 });
      return;
    }
    glow.value = withRepeat(
      withSequence(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) })),
      -1,
      true
    );
  }, [disabled, loading, subtlePulse, glow]);

  const aStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: 0.88 + glow.value * 0.12,
  }));

  const bg = variant === 'primary' ? colors.accentHot : colors.surface2;
  const fg = variant === 'primary' ? '#031018' : colors.text;
  const border = variant === 'primary' ? 'transparent' : colors.borderStrong;

  return (
    <AnimatedPressable
      onPressIn={() => {
        scale.value = withSpring(0.97, { damping: 16, stiffness: 220 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 200 });
      }}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.btn,
        { backgroundColor: bg, borderColor: border },
        variant === 'primary' && shadow.soft,
        aStyle,
        (disabled || loading) && styles.off,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.txt, { color: fg }]}>{label}</Text>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: space.lg + 2,
    paddingHorizontal: space.xl,
    borderRadius: radii.lg,
    alignItems: 'center',
    borderWidth: 1,
  },
  txt: { fontSize: font.body, fontWeight: '800', letterSpacing: 2 },
  off: { opacity: 0.45 },
});
