import Constants from 'expo-constants';
import { Platform } from 'react-native';

function extractHost(uri?: string | null): string | null {
  if (!uri) return null;
  const cleaned = uri.replace(/^https?:\/\//, '').split('/')[0];
  return cleaned.split(':')[0] || null;
}

function resolveDefaultApiUrl(): string {
  if (Platform.OS === 'web') {
    return 'http://localhost:4000/api/v1';
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    (Constants.manifest2 as { extra?: { expoGo?: { debuggerHost?: string } } } | null)
      ?.extra?.expoGo?.debuggerHost;

  const host = extractHost(hostUri);

  if (
    host &&
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    !host.endsWith('.exp.direct')
  ) {
    return `http://${host}:4000/api/v1`;
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:4000/api/v1'
    : 'http://localhost:4000/api/v1';
}

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || resolveDefaultApiUrl();
