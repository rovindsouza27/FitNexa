import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBadge, AppButton, AppCard, AppHeader } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';

export default function AdminProfileScreen() {
  const { user, clearSession } = useAuthStore();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader title="Admin Account" />
        <AppCard style={styles.card}>
          <Text style={styles.name}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.badgeWrap}>
            <AppBadge label={user?.role ?? 'PLATFORM_ADMIN'} tone="info" />
          </View>
        </AppCard>
        <AppButton
          title="Sign Out"
          variant="danger"
          onPress={() => void clearSession()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, padding: Spacing.xl },
  card: { marginBottom: Spacing.xl },
  name: { ...Typography.h3, color: Colors.text },
  email: { ...Typography.body, color: Colors.textSecondary, marginTop: 4 },
  badgeWrap: { marginTop: Spacing.md },
});

