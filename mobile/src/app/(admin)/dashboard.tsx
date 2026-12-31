import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppErrorState,
  AppHeader,
  AppLoader,
  StatCard,
} from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { gymService } from '@/services/authService';

export default function AdminDashboardScreen() {
  const queryClient = useQueryClient();

  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: gymService.getAdminStats,
  });

  const gymsQuery = useQuery({
    queryKey: ['admin-gyms'],
    queryFn: gymService.listAllGyms,
  });

  const statusMutation = useMutation({
    mutationFn: (vars: { gymId: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      gymService.updateGymStatus(vars.gymId, vars.status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-gyms'] });
    },
  });

  if (statsQuery.isLoading || gymsQuery.isLoading) {
    return <AppLoader message="Loading platform overview..." />;
  }

  if (statsQuery.isError || gymsQuery.isError) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppErrorState
          onRetry={() => {
            void statsQuery.refetch();
            void gymsQuery.refetch();
          }}
        />
      </SafeAreaView>
    );
  }

  const stats = statsQuery.data;
  const gyms = gymsQuery.data?.items ?? [];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={statsQuery.isRefetching || gymsQuery.isRefetching}
            onRefresh={() => {
              void statsQuery.refetch();
              void gymsQuery.refetch();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <AppHeader
          title="Platform Admin"
          subtitle="FitCore SaaS Control Plane"
          rightAction={<AppBadge label="ADMIN" tone="info" />}
        />

        <View style={styles.grid}>
          <StatCard
            label="Total Gyms"
            value={stats?.totalGyms ?? 0}
            icon="business-outline"
            accentColor={Colors.primary}
            subtitle={`${stats?.activeGyms ?? 0} active`}
          />
          <StatCard
            label="Total Members"
            value={stats?.totalMembers ?? 0}
            icon="people-outline"
            accentColor={Colors.secondary}
            subtitle={`${stats?.totalUsers ?? 0} users`}
          />
        </View>

        <Text style={styles.sectionTitle}>Registered Gyms</Text>

        {gyms.map((gym) => {
          const isActive = gym.status === 'ACTIVE';
          return (
            <AppCard key={gym.id} style={styles.gymCard}>
              <View style={styles.rowBetween}>
                <View style={styles.gymInfo}>
                  <Text style={styles.title}>{gym.name}</Text>
                  <Text style={styles.desc}>
                    {gym.city} • {gym._count?.members ?? 0} members •{' '}
                    {gym._count?.staff ?? 0} staff
                  </Text>
                </View>
                <AppBadge
                  label={gym.status}
                  tone={isActive ? 'success' : 'error'}
                />
              </View>
              <AppButton
                title={isActive ? 'Suspend Gym' : 'Activate Gym'}
                variant={isActive ? 'danger' : 'primary'}
                loading={statusMutation.isPending}
                onPress={() =>
                  statusMutation.mutate({
                    gymId: gym.id,
                    status: isActive ? 'SUSPENDED' : 'ACTIVE',
                  })
                }
                style={{ height: 40, marginTop: Spacing.md }}
              />
            </AppCard>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  grid: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
  },
  gymCard: { marginBottom: Spacing.md },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gymInfo: { flex: 1, marginRight: Spacing.sm },
  title: { ...Typography.h3, color: Colors.text },
  desc: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
});
