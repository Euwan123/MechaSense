import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LogProvider } from './src/context/LogContext';
import { LocaleProvider } from './src/context/LocaleContext';
import { DiagnosisProvider } from './src/context/DiagnosisContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <LocaleProvider>
          <DiagnosisProvider>
            <LogProvider>
              <StatusBar style="light" />
              <RootNavigator />
            </LogProvider>
          </DiagnosisProvider>
        </LocaleProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
