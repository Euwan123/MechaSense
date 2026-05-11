import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { radii, space, font } from '../theme/tokens';

const LABELS = ['SUB', 'LOW', 'MID', 'HIGH', 'AIR'];

export function BandBars({ values }) {
  return (
    <View style={styles.row}>
      {LABELS.map((label, i) => {
        const h = Math.min(100, Math.max(0, (values[i] || 0) * 100));
        return (
          <View key={label} style={styles.col}>
            <View style={styles.track}>
              <View style={[styles.fill, { height: `${h}%` }]} />
            </View>
            <Text style={styles.cap}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.sm,
    marginTop: space.md,
  },
  col: { flex: 1, alignItems: 'center' },
  track: {
    width: '100%',
    height: 76,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    backgroundColor: colors.accentHot,
    minHeight: 3,
    borderBottomLeftRadius: radii.md,
    borderBottomRightRadius: radii.md,
  },
  cap: {
    marginTop: space.sm,
    fontSize: font.micro,
    color: colors.muted,
    letterSpacing: 1,
    fontWeight: '700',
  },
});
