import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { token, user, isHydrated, hydrate } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isHydrated) return;

    const currentGroup = segments[0];
    const inAuthGroup = currentGroup === '(auth)';

    if (!token || !user) {
      if (!inAuthGroup) {
        router.replace('/(auth)/welcome');
      }
      return;
    }

    if (user.role === 'PLATFORM_ADMIN' && currentGroup !== '(admin)') {
      router.replace('/(admin)/dashboard');
    } else if (user.role === 'GYM_MEMBER' && currentGroup !== '(member)') {
      router.replace('/(member)/dashboard');
    } else if (
      (user.role === 'GYM_OWNER' || user.role === 'GYM_STAFF') &&
      currentGroup !== '(gym)'
    ) {
      router.replace('/(gym)/dashboard');
    }
  }, [isHydrated, token, user, segments, router]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <AuthGate>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
            }}
          />
        </AuthGate>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
