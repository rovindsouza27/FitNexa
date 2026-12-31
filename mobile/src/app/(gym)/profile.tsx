import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
} from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { gymService } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';

export default function GymProfileScreen() {
  const { user, clearSession } = useAuthStore();
  const queryClient = useQueryClient();
  const isOwner = user?.role === 'GYM_OWNER';

  const { data: gym } = useQuery({
    queryKey: ['my-gym'],
    queryFn: gymService.getMyGym,
  });

  const [upiId, setUpiId] = useState('');
  const [upiDisplayName, setUpiDisplayName] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (gym) {
      setUpiId(gym.upiId ?? '');
      setUpiDisplayName(gym.upiDisplayName ?? gym.name);
    }
  }, [gym]);

  const updateMutation = useMutation({
    mutationFn: gymService.updateMyGym,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-gym'] });
      setSaveError(null);
      setSaveMessage('UPI settings saved.');
    },
    onError: (err) => {
      setSaveMessage(null);
      setSaveError(err instanceof ApiError ? err.message : 'Unable to save.');
    },
  });

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppHeader title="Account & Gym" />

        <AppCard style={styles.card}>
          <Text style={styles.name}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.badgeWrap}>
            <AppBadge label={user?.role ?? 'GYM_OWNER'} tone="info" />
          </View>
        </AppCard>

        {isOwner ? (
          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Zero-Fee UPI Payments</Text>
            <Text style={styles.hint}>
              Members can pay directly to your UPI ID with 0% gateway fees.
            </Text>
            <AppInput
              label="Gym UPI ID"
              placeholder="yourgym@okicici"
              autoCapitalize="none"
              value={upiId}
              onChangeText={setUpiId}
            />
            <AppInput
              label="Payee Display Name"
              placeholder="Iron Pulse Fitness"
              value={upiDisplayName}
              onChangeText={setUpiDisplayName}
            />
            {saveMessage ? (
              <Text style={styles.success}>{saveMessage}</Text>
            ) : null}
            {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
            <AppButton
              title="Save UPI Settings"
              loading={updateMutation.isPending}
              onPress={() =>
                updateMutation.mutate({
                  upiId: upiId.trim(),
                  upiDisplayName: upiDisplayName.trim(),
                })
              }
            />
          </AppCard>
        ) : null}

        <AppButton
          title="Sign Out"
          variant="danger"
          onPress={() => void clearSession()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  card: { marginBottom: Spacing.xl },
  name: { ...Typography.h3, color: Colors.text },
  email: { ...Typography.body, color: Colors.textSecondary, marginTop: 4 },
  badgeWrap: { marginTop: Spacing.md },
  sectionTitle: {
    ...Typography.label,
    color: Colors.primary,
    textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  hint: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  success: {
    ...Typography.caption,
    color: Colors.success,
    marginBottom: Spacing.sm,
  },
  error: {
    ...Typography.caption,
    color: Colors.error,
    marginBottom: Spacing.sm,
  },
});
