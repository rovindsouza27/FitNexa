import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { gymService } from '@/services/authService';
import {
  attendanceService,
  paymentService,
} from '@/services/operationsService';
import { useAuthStore } from '@/stores/authStore';

export default function GymDashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const gymQuery = useQuery({
    queryKey: ['my-gym'],
    queryFn: gymService.getMyGym,
  });
  const attendanceQuery = useQuery({
    queryKey: ['attendance-stats'],
    queryFn: attendanceService.getStats,
  });
  const paymentQuery = useQuery({
    queryKey: ['payment-summary'],
    queryFn: paymentService.getSummary,
  });

  const isLoading =
    gymQuery.isLoading || attendanceQuery.isLoading || paymentQuery.isLoading;
  const isRefetching =
    gymQuery.isRefetching ||
    attendanceQuery.isRefetching ||
    paymentQuery.isRefetching;

  const refetchAll = () => {
    void gymQuery.refetch();
    void attendanceQuery.refetch();
    void paymentQuery.refetch();
  };

  if (isLoading) {
    return <AppLoader message="Loading gym workspace..." />;
  }

  if (gymQuery.isError) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppErrorState
          message={
            gymQuery.error instanceof Error
              ? gymQuery.error.message
              : undefined
          }
          onRetry={refetchAll}
        />
      </SafeAreaView>
    );
  }

  const gym = gymQuery.data;
  const attStats = attendanceQuery.data;
  const paySummary = paymentQuery.data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetchAll}
            tintColor={Colors.primary}
          />
        }
      >
        <AppHeader
          title={gym?.name ?? 'Gym Dashboard'}
          subtitle={`Welcome, ${user?.firstName ?? 'Owner'}`}
          rightAction={
            <AppBadge
              label={gym?.status ?? 'ACTIVE'}
              tone={gym?.status === 'ACTIVE' ? 'success' : 'warning'}
            />
          }
        />

        <View style={styles.grid}>
          <StatCard
            label="Active Members"
            value={attStats?.totalActiveMembers ?? gym?._count?.members ?? 0}
            icon="people-outline"
            accentColor={Colors.primary}
          />
          <StatCard
            label="Today Check-ins"
            value={attStats?.todayCheckIns ?? 0}
            icon="qr-code-outline"
            accentColor={Colors.secondary}
          />
        </View>

        <View style={styles.grid}>
          <StatCard
            label="Monthly Revenue"
            value={`₹${(paySummary?.monthlyRevenue ?? 0).toLocaleString('en-IN')}`}
            icon="cash-outline"
            accentColor={Colors.success}
            subtitle={`${paySummary?.monthlyPaymentsCount ?? 0} payments`}
          />
          <StatCard
            label="Pending Dues"
            value={`₹${(paySummary?.pendingAmount ?? 0).toLocaleString('en-IN')}`}
            icon="time-outline"
            accentColor={Colors.warning}
            subtitle={`${paySummary?.pendingCount ?? 0} pending`}
          />
        </View>

        <AppCard style={styles.infoCard}>
          <Text style={styles.cardTitle}>Gym Workspace Code</Text>
          <Text style={styles.slug}>{gym?.slug}</Text>
          <Text style={styles.hint}>
            Share this slug with new members so they can join your gym during
            sign-up.
          </Text>
        </AppCard>

        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push('/(gym)/trainers')}
            style={styles.quickCard}
          >
            <Ionicons name="barbell-outline" size={22} color={Colors.primary} />
            <Text style={styles.quickLabel}>Trainers</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(gym)/reports')}
            style={styles.quickCard}
          >
            <Ionicons name="stats-chart-outline" size={22} color={Colors.secondary} />
            <Text style={styles.quickLabel}>Reports</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(gym)/notifications')}
            style={styles.quickCard}
          >
            <Ionicons name="notifications-outline" size={22} color={Colors.warning} />
            <Text style={styles.quickLabel}>Alerts</Text>
          </Pressable>
          {user?.role === 'GYM_OWNER' ? (
            <Pressable
              onPress={() => router.push('/(gym)/staff')}
              style={styles.quickCard}
            >
              <Ionicons name="id-card-outline" size={22} color={Colors.success} />
              <Text style={styles.quickLabel}>Staff</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  grid: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  infoCard: {
    marginTop: Spacing.sm,
  },
  cardTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  slug: {
    ...Typography.h2,
    color: Colors.primary,
    marginTop: Spacing.xs,
  },
  hint: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  quickCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  quickLabel: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
});
