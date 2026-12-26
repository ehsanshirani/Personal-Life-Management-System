import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

// The Android emulator reaches the host machine through 10.0.2.2.
const defaultApiUrl = Platform.select({
  android: 'http://10.0.2.2:4000',
  default: 'http://localhost:4000',
});
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? defaultApiUrl;

type ApiStatus = 'checking...' | 'connected' | 'unavailable';

export default function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking...');

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    let mounted = true;

    fetch(`${API_URL}/health`, { signal: controller.signal })
      .then((response) => response.ok)
      .catch(() => false)
      .then((healthy) => {
        clearTimeout(timeout);
        if (mounted) setApiStatus(healthy ? 'connected' : 'unavailable');
      });

    return () => {
      mounted = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Personal Life Management System</Text>
      <Text style={styles.tagline}>
        One place to manage your time, money, and life.
      </Text>
      <Text>API: {apiStatus}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
  },
});
