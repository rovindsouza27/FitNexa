import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppErrorState,
  AppHeader,
  AppLoader,
  AppModal,
} from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { memberService, membershipService } from '@/services/memberService';

export default function MemberDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  const { data: member, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['member', id],
    queryFn: () => memberService.getById(id),
    enabled: Boolean(id),
  });

  const { data: plans } = useQuery({
    queryKey: ['membership-plans', true],
    queryFn: () => membershipService.listPlans(true),
  });

  const assignMutation = useMutation({
    mutationFn: (planId: string) =>
      membershipService.assignSubscription({ memberId: id, planId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['member', id] });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      setAssignModalOpen(false);
    },
  });

  const renewMutation = useMutation({
    mutationFn: membershipService.renewSubscription,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['member', id] });
    },
  });

  const freezeMutation = useMutation({
    mutationFn: membershipService.freezeSubscription,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['member', id] });
    },
  });

  if (isLoading) return <AppLoader message="Loading member profile..." />;
  if (isError || !member) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppErrorState
          message={error instanceof Error ? error.message : 'Member not found'}
          onRetry={() => void refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppHeader
          title={`${member.user.firstName} ${member.user.lastName}`}
          subtitle={member.memberCode}
          showBack
          rightAction={
            <AppBadge
              label={member.status}
              tone={member.status === 'ACTIVE' ? 'success' : 'warning'}
            />
          }
        />

        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <Text style={styles.detailText}>Email: {member.user.email}</Text>
          <Text style={styles.detailText}>
            Phone: {member.user.phone || 'Not provided'}
          </Text>
          <Text style={styles.detailText}>
            Emergency Contact: {member.emergencyContactName || 'Not provided'}{' '}
            {member.emergencyContactPhone
              ? `(${member.emergencyContactPhone})`
              : ''}
          </Text>
        </AppCard>

        <View style={styles.subHeader}>
          <Text style={styles.sectionTitle}>Memberships</Text>
          <AppButton
            title="+ Assign Plan"
            onPress={() => setAssignModalOpen(true)}
            style={styles.smallBtn}
          />
        </View>

        {member.subscriptions && member.subscriptions.length > 0 ? (
          member.subscriptions.map((sub) => (
            <AppCard key={sub.id} style={styles.subCard}>
              <View style={styles.subTop}>
                <Text style={styles.planName}>{sub.plan.name}</Text>
                <AppBadge
                  label={sub.status}
                  tone={
                    sub.status === 'ACTIVE'
                      ? 'success'
                      : sub.status === 'FROZEN'
                        ? 'info'
                        : 'warning'
                  }
                />
              </View>
              <Text style={styles.detailText}>
                {sub.startDate.slice(0, 10)} → {sub.endDate.slice(0, 10)}
              </Text>
              <View style={styles.subActions}>
                <AppButton
                  title="Renew"
                  variant="outline"
                  loading={renewMutation.isPending}
                  onPress={() => renewMutation.mutate(sub.id)}
                  style={styles.actionBtn}
                />
                {sub.status === 'ACTIVE' ? (
                  <AppButton
                    title="Freeze"
                    variant="secondary"
                    loading={freezeMutation.isPending}
                    onPress={() => freezeMutation.mutate(sub.id)}
                    style={styles.actionBtn}
                  />
                ) : null}
              </View>
            </AppCard>
          ))
        ) : (
          <AppCard>
            <Text style={styles.detailText}>
              No membership assigned yet. Tap "+ Assign Plan" to start.
            </Text>
          </AppCard>
        )}

        <AppModal
          visible={assignModalOpen}
          title="Select Membership Plan"
          onClose={() => setAssignModalOpen(false)}
        >
          {plans && plans.length > 0 ? (
            plans.map((plan) => (
              <Pressable
                key={plan.id}
                onPress={() => assignMutation.mutate(plan.id)}
                style={styles.planOption}
              >
                <View>
                  <Text style={styles.planName}>{plan.name}</Text>
                  <Text style={styles.detailText}>
                    {plan.durationDays} days
                  </Text>
                </View>
                <Text style={styles.planPrice}>
                  ₹{Number(plan.price).toLocaleString('en-IN')}
                </Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.detailText}>
              No active plans found. Create a plan in the Plans tab first.
            </Text>
          )}
        </AppModal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  card: { marginBottom: Spacing.lg },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
  },
  detailText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  smallBtn: { height: 38, paddingHorizontal: Spacing.md },
  subCard: { marginBottom: Spacing.md },
  subTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  planName: { ...Typography.h3, color: Colors.text },
  subActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  actionBtn: { flex: 1, height: 40 },
  planOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  planPrice: { ...Typography.h3, color: Colors.primary },
});

