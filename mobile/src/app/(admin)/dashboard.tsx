import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBadge, AppCard, AppHeader } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';

export default function AdminDashboardScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppHeader
          title="Platform Admin"
          subtitle="FitCore SaaS Control Plane"
          rightAction={<AppBadge label="ADMIN" tone="info" />}
        />
        <AppCard>
          <Text style={styles.title}>Multi-Gym Overview</Text>
          <Text style={styles.desc}>
            Platform-wide gym directory, activation controls, and aggregate
            statistics will appear here.
          </Text>
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  title: { ...Typography.h3, color: Colors.text },
  desc: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
});

