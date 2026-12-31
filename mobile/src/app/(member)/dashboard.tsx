import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  Linking,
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
  AppButton,
  AppCard,
  AppEmptyState,
  AppErrorState,
  AppHeader,
  AppInput,
  AppLoader,
  AppModal,
  StatCard,
} from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { memberService } from '@/services/memberService';
import { paymentService } from '@/services/operationsService';
import { notificationService } from '@/services/phase7Service';
import { useAuthStore } from '@/stores/authStore';

export default function MemberDashboardScreen() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [utr, setUtr] = useState('');
  const [upiError, setUpiError] = useState<string | null>(null);
  const [upiSuccess, setUpiSuccess] = useState<string | null>(null);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [inboxModalOpen, setInboxModalOpen] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<{
    id: string;
    title: string;
    description?: string | null;
    exercises?: Array<Record<string, unknown>>;
    trainer?: { id: string; name: string } | null;
  } | null>(null);

  const readNotifMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-mine'] });
    },
  });

  const submitUpiMutation = useMutation({
    mutationFn: paymentService.memberSubmitUpi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['member-portal'] });
      setUtr('');
      setUpiError(null);
      setUpiModalOpen(false);
      setUpiSuccess('UPI reference submitted! Your gym will verify and activate your plan.');
    },
    onError: (err) => {
      setUpiError(err instanceof ApiError ? err.message : 'Unable to submit UTR.');
    },
  });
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
          <Pressable
            style={styles.statTap}
            onPress={() => setAttendanceModalOpen(true)}
          >
            <StatCard
              label="Check-ins"
              value={portal.attendances.length}
              icon="qr-code-outline"
              accentColor={Colors.primary}
              subtitle="Tap for history"
            />
          </Pressable>
          <Pressable
            style={styles.statTap}
            onPress={() => setInboxModalOpen(true)}
          >
            <StatCard
              label="Unread Alerts"
              value={notifQuery.data?.unreadCount ?? 0}
              icon="notifications-outline"
              accentColor={Colors.secondary}
              subtitle="Tap to open inbox"
            />
          </Pressable>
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
          {upiSuccess ? <Text style={styles.successText}>{upiSuccess}</Text> : null}
          {portal.gym.upiId &&
          portal.gym.membershipPlans &&
          portal.gym.membershipPlans.length > 0 ? (
            <AppButton
              title="Pay / Renew via UPI (0% Fee)"
              variant="secondary"
              onPress={() => {
                setSelectedPlanId(portal.gym.membershipPlans?.[0]?.id ?? '');
                setUpiModalOpen(true);
              }}
              style={{ marginTop: Spacing.sm }}
            />
          ) : null}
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
              <Pressable
                key={wp.id}
                onPress={() => setSelectedWorkout(wp)}
                style={styles.listItem}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{wp.title}</Text>
                  <Text style={styles.linkText}>View</Text>
                </View>
                <Text style={styles.muted}>
                  {wp.trainer ? `Coach: ${wp.trainer.name}` : 'Custom Plan'}
                </Text>
              </Pressable>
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

        <AppModal
          visible={upiModalOpen}
          title="Pay via UPI (0% Fee)"
          onClose={() => setUpiModalOpen(false)}
        >
          {upiError ? <Text style={styles.errorText}>{upiError}</Text> : null}
          <Text style={styles.sectionTitle}>1. Select Plan</Text>
          <View style={styles.planList}>
            {(portal.gym.membershipPlans ?? []).map((p) => {
              const active = selectedPlanId === p.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setSelectedPlanId(p.id)}
                  style={[styles.planChip, active && styles.planChipActive]}
                >
                  <Text
                    style={[
                      styles.planChipText,
                      active && styles.planChipTextActive,
                    ]}
                  >
                    {p.name} — ₹{Number(p.price).toLocaleString('en-IN')}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.muted}>
            UPI ID: {portal.gym.upiId}
          </Text>

          <AppButton
            title="2. Open UPI App to Pay"
            variant="outline"
            onPress={() => {
              const plan = portal.gym.membershipPlans?.find(
                (p) => p.id === selectedPlanId,
              );
              if (!plan || !portal.gym.upiId) return;
              const upiUrl = `upi://pay?pa=${encodeURIComponent(
                portal.gym.upiId,
              )}&pn=${encodeURIComponent(
                portal.gym.upiDisplayName || portal.gym.name,
              )}&am=${Number(plan.price)}&cu=INR&tn=${encodeURIComponent(
                `${portal.memberCode} ${plan.name}`,
              )}`;
              void Linking.openURL(upiUrl).catch(() => {
                setUpiError('No UPI app found on this device. Pay manually to the UPI ID above and enter your UTR.');
              });
            }}
            style={{ marginVertical: Spacing.md }}
          />

          <AppInput
            label="3. Enter 12-Digit UPI UTR / Reference"
            placeholder="436512890123"
            value={utr}
            onChangeText={setUtr}
          />

          <AppButton
            title="Submit for Verification"
            loading={submitUpiMutation.isPending}
            onPress={() => {
              if (!selectedPlanId || !utr.trim()) {
                setUpiError('Select a plan and enter your UPI UTR.');
                return;
              }
              submitUpiMutation.mutate({
                planId: selectedPlanId,
                transactionRef: utr.trim(),
              });
            }}
          />
        </AppModal>

        <AppModal
          visible={attendanceModalOpen}
          title="Attendance History"
          onClose={() => setAttendanceModalOpen(false)}
        >
          {portal.attendances.length > 0 ? (
            portal.attendances.slice(0, 10).map((att) => (
              <View key={att.id} style={styles.modalRow}>
                <Text style={styles.itemTitle}>
                  {new Date(att.checkInAt).toLocaleDateString()} •{' '}
                  {new Date(att.checkInAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
                <AppBadge label={att.method} tone="info" />
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No check-ins recorded yet.</Text>
          )}
        </AppModal>

        <AppModal
          visible={inboxModalOpen}
          title="Notifications"
          onClose={() => setInboxModalOpen(false)}
        >
          {notifications.length > 0 ? (
            notifications.slice(0, 10).map((n) => (
              <Pressable
                key={n.id}
                onPress={() => {
                  if (!n.isRead) readNotifMutation.mutate(n.id);
                }}
                style={styles.notifItem}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{n.title}</Text>
                  <AppBadge
                    label={n.isRead ? 'READ' : 'NEW'}
                    tone={n.isRead ? 'neutral' : 'info'}
                  />
                </View>
                <Text style={styles.muted}>{n.body}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.muted}>No notifications yet.</Text>
          )}
        </AppModal>

        <AppModal
          visible={Boolean(selectedWorkout)}
          title={selectedWorkout?.title ?? 'Workout Plan'}
          onClose={() => setSelectedWorkout(null)}
        >
          {selectedWorkout?.description ? (
            <Text style={styles.muted}>{selectedWorkout.description}</Text>
          ) : null}
          {selectedWorkout?.exercises && selectedWorkout.exercises.length > 0 ? (
            selectedWorkout.exercises.map((ex, idx) => (
              <View key={idx} style={styles.notifItem}>
                <Text style={styles.itemTitle}>
                  {String(ex.day ?? `Day ${idx + 1}`)}
                  {ex.focus ? ` — ${String(ex.focus)}` : ''}
                </Text>
                {Array.isArray(ex.exercises) ? (
                  <Text style={styles.muted}>
                    {ex.exercises.map(String).join(', ')}
                  </Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No exercise details added yet.</Text>
          )}
        </AppModal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  grid: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  statTap: { flex: 1 },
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
  successText: { ...Typography.caption, color: Colors.success, marginTop: 4 },
  errorText: { ...Typography.caption, color: Colors.error, marginBottom: Spacing.sm },
  planList: { gap: Spacing.xs, marginBottom: Spacing.md },
  planChip: {
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  planChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  planChipText: { ...Typography.bodyMedium, color: Colors.text },
  planChipTextActive: { color: Colors.primaryText, fontWeight: '700' },
  linkText: { ...Typography.caption, color: Colors.primary, fontWeight: '600' },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  notifItem: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 4,
  },
});
