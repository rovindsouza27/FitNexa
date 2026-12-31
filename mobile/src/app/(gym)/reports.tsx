import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppCard,
  AppErrorState,
  AppHeader,
  AppLoader,
  StatCard,
} from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { reportService } from '@/services/phase7Service';

export default function GymReportsScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['reports-overview'],
    queryFn: reportService.getOverview,
  });

  if (isLoading) return <AppLoader message="Loading reports..." />;
  if (isError || !data) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={Colors.primary}
          />
        }
      >
        <AppHeader
          title="Reports & Analytics"
          subtitle="Monthly performance snapshot"
          showBack
        />

        <View style={styles.grid}>
          <StatCard
            label="New This Month"
            value={data.members.newThisMonth}
            icon="trending-up-outline"
            accentColor={Colors.primary}
            subtitle={`${data.members.active} active / ${data.members.total} total`}
          />
          <StatCard
            label="7-Day Check-ins"
            value={data.attendance.last7DaysTotal}
            icon="calendar-outline"
            accentColor={Colors.secondary}
          />
        </View>

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Revenue by Payment Method</Text>
          {data.revenue.byMethod.length > 0 ? (
            data.revenue.byMethod.map((row) => (
              <View key={row.method} style={styles.rowBetween}>
                <Text style={styles.rowLabel}>
                  {row.method} ({row.count})
                </Text>
                <Text style={styles.rowValue}>
                  ₹{row.total.toLocaleString('en-IN')}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No completed payments yet.</Text>
          )}
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Expiring in Next 7 Days</Text>
          {data.expiringSubscriptions.length > 0 ? (
            data.expiringSubscriptions.map((sub) => (
              <View key={sub.id} style={styles.rowBetween}>
                <View>
                  <Text style={styles.rowLabel}>
                    {sub.member.user.firstName} {sub.member.user.lastName}
                  </Text>
                  <Text style={styles.muted}>
                    {sub.plan.name} • {sub.endDate.slice(0, 10)}
                  </Text>
                </View>
                <AppBadge label="EXPIRING" tone="warning" />
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No memberships expiring soon.</Text>
          )}
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  grid: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  card: { marginBottom: Spacing.lg, gap: Spacing.sm },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  rowLabel: { ...Typography.bodyMedium, color: Colors.text },
  rowValue: { ...Typography.bodyMedium, fontWeight: '700', color: Colors.primary },
  muted: { ...Typography.caption, color: Colors.textSecondary },
});

