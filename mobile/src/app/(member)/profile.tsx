import { Image } from 'expo-image';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBadge, AppButton, AppCard, AppHeader } from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { authService } from '@/services/authService';
import { pickAndUploadImage } from '@/services/uploadService';
import { useAuthStore } from '@/stores/authStore';

export default function MemberProfileScreen() {
  const { token, user, setSession, clearSession } = useAuthStore();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUploadAvatar = async () => {
    setUploadError(null);
    setUploading(true);
    try {
      const url = await pickAndUploadImage('avatars');
      if (url && token) {
        const updated = await authService.updateAvatar(url);
        await setSession(token, { ...user!, avatarUrl: updated.avatarUrl });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader title="My Profile" />
        <AppCard style={styles.card}>
          <View style={styles.row}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>
                  {user?.firstName?.[0] ?? 'M'}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {user?.firstName} {user?.lastName}
              </Text>
              <Text style={styles.email}>{user?.email}</Text>
              <View style={styles.badgeWrap}>
                <AppBadge label={user?.role ?? 'GYM_MEMBER'} tone="success" />
              </View>
            </View>
          </View>
          {uploadError ? <Text style={styles.error}>{uploadError}</Text> : null}
          <AppButton
            title="Change Profile Photo"
            variant="outline"
            loading={uploading}
            onPress={() => void handleUploadAvatar()}
            style={{ marginTop: Spacing.md, height: 42 }}
          />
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
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 60, height: 60, borderRadius: Radii.full },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...Typography.h2, color: Colors.primary },
  name: { ...Typography.h3, color: Colors.text },
  email: { ...Typography.body, color: Colors.textSecondary, marginTop: 4 },
  badgeWrap: { marginTop: Spacing.sm },
  error: { ...Typography.caption, color: Colors.error, marginTop: Spacing.sm },
});

