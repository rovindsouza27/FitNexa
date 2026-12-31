import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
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
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { authService, gymService } from '@/services/authService';
import { pickAndUploadImage } from '@/services/uploadService';
import { useAuthStore } from '@/stores/authStore';

export default function GymProfileScreen() {
  const { token, user, setSession, clearSession } = useAuthStore();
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
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleUploadAvatar = async () => {
    setSaveError(null);
    setUploadingAvatar(true);
    try {
      const url = await pickAndUploadImage('avatars');
      if (url && token) {
        const updated = await authService.updateAvatar(url);
        await setSession(token, { ...user!, avatarUrl: updated.avatarUrl });
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUploadLogo = async () => {
    setSaveError(null);
    setUploadingLogo(true);
    try {
      const url = await pickAndUploadImage('gym-logos');
      if (url) {
        await gymService.updateMyGym({ logoUrl: url });
        void queryClient.invalidateQueries({ queryKey: ['my-gym'] });
        setSaveMessage('Gym logo updated.');
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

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
          <View style={styles.profileRow}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {user?.firstName} {user?.lastName}
              </Text>
              <Text style={styles.email}>{user?.email}</Text>
              <View style={styles.badgeWrap}>
                <AppBadge label={user?.role ?? 'GYM_OWNER'} tone="info" />
              </View>
            </View>
          </View>
          <View style={styles.uploadRow}>
            <AppButton
              title="Change Avatar"
              variant="outline"
              loading={uploadingAvatar}
              onPress={() => void handleUploadAvatar()}
              style={{ flex: 1, height: 40 }}
            />
            {isOwner ? (
              <AppButton
                title="Upload Gym Logo"
                variant="secondary"
                loading={uploadingLogo}
                onPress={() => void handleUploadLogo()}
                style={{ flex: 1, height: 40 }}
              />
            ) : null}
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
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 54, height: 54, borderRadius: Radii.full },
  uploadRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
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
