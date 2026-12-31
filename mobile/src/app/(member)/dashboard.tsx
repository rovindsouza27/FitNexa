import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppCard,
  AppEmptyState,
  AppErrorState,
  AppHeader,
  AppLoader,
  StatCard,
} from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { memberService } from '@/services/memberService';
import { notificationService } from '@/services/phase7Service';
import { useAuthStore } from '@/stores/authStore';

export default function MemberDashboardScreen() {
  const user = useAuthStore((s) => s.user);
  const portalQuery = useQuery({
    queryKey: ['member-portal'],
    queryFn: memberService.getMyPortal,
    enabled: Boolean(user?.gymId),
  });
  const notifQuery = useQuery({
    queryKey: ['notifications-mine'],
    queryFn: notificationService.listMine,
  });

  if (!user?.gymId) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <AppHeader title={`Hi, ${user?.firstName ?? 'Member'}`} />
          <AppEmptyState
            icon="barbell-outline"
            title="Not Linked to a Gym Yet"
            description="Ask your gym owner to add your email or register with your gym's code."
          />
        </View>
      </SafeAreaView>
    );
  }

  if (portalQuery.isLoading) {
    return <AppLoader message="Loading your fitness portal..." />;
  }

  if (portalQuery.isError || !portalQuery.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppErrorState
          message={
            portalQuery.error instanceof Error
              ? portalQuery.error.message
              : undefined
          }
          onRetry={() => void portalQuery.refetch()}
        />
      </SafeAreaView>
    );
  }

  const portal = portalQuery.data;
  const currentSub = portal.subscriptions[0];
  const notifications = notifQuery.data?.items ?? [];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={portalQuery.isRefetching}
            onRefresh={() => {
              void portalQuery.refetch();
              void notifQuery.refetch();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        <AppHeader
          title={`Hi, ${user.firstName}`}
          subtitle={`${portal.gym.name} • ${portal.memberCode}`}
          rightAction={
            <AppBadge
              label={portal.status}
              tone={portal.status === 'ACTIVE' ? 'success' : 'warning'}
            />
          }
        />

        <View style={styles.grid}>
          <StatCard
            label="Check-ins"
            value={portal.attendances.length}
            icon="qr-code-outline"
            accentColor={Colors.primary}
          />
          <StatCard
            label="Unread Alerts"
            value={notifQuery.data?.unreadCount ?? 0}
            icon="notifications-outline"
            accentColor={Colors.secondary}
          />
        </View>

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Membership</Text>
          {currentSub ? (
            <>
              <View style={styles.rowBetween}>
                <Text style={styles.value}>{currentSub.plan.name}</Text>
                <AppBadge
                  label={currentSub.status}
                  tone={currentSub.status === 'ACTIVE' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.muted}>
                Valid until {currentSub.endDate.slice(0, 10)}
              </Text>
            </>
          ) : (
            <Text style={styles.muted}>No active membership plan yet.</Text>
          )}
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Assigned Trainer</Text>
          {portal.assignedTrainer ? (
            <>
              <Text style={styles.value}>{portal.assignedTrainer.name}</Text>
              <Text style={styles.muted}>
                {portal.assignedTrainer.specialization || 'Personal Coach'}
              </Text>
            </>
          ) : (
            <Text style={styles.muted}>No trainer assigned yet.</Text>
          )}
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Workout Plans</Text>
          {portal.workoutPlans.length > 0 ? (
            portal.workoutPlans.map((wp) => (
              <View key={wp.id} style={styles.listItem}>
                <Text style={styles.itemTitle}>{wp.title}</Text>
                <Text style={styles.muted}>
                  {wp.trainer ? `Coach: ${wp.trainer.name}` : 'Custom Plan'}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No workout plans assigned yet.</Text>
          )}
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Recent Payments</Text>
          {portal.payments.length > 0 ? (
            portal.payments.slice(0, 5).map((p) => (
              <View key={p.id} style={styles.rowBetween}>
                <Text style={styles.muted}>
                  {p.method} {p.receiptNumber ? `• ${p.receiptNumber}` : ''}
                </Text>
                <Text style={styles.itemTitle}>
                  ₹{Number(p.amount).toLocaleString('en-IN')}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No payments recorded yet.</Text>
          )}
        </AppCard>

        {notifications.length > 0 ? (
          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Latest Announcement</Text>
            <Text style={styles.itemTitle}>{notifications[0].title}</Text>
            <Text style={styles.muted}>{notifications[0].body}</Text>
          </AppCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  grid: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  card: { marginBottom: Spacing.md, gap: Spacing.xs },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  value: { ...Typography.h3, color: Colors.text },
  listItem: { paddingVertical: 4 },
  itemTitle: { ...Typography.bodyMedium, fontWeight: '600', color: Colors.text },
  muted: { ...Typography.caption, color: Colors.textSecondary },
});
