import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

export function ScreenShell({ children, edges = ['top', 'left', 'right'] }) {
  return (
    <LinearGradient colors={[colors.gradientTop, colors.gradientBot]} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={edges}>
        <View style={styles.flex}>{children}</View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
