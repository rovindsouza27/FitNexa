import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppCard,
  AppEmptyState,
  AppHeader,
  AppLoader,
} from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { memberService } from '@/services/memberService';
import { useAuthStore } from '@/stores/authStore';

export default function MemberDigitalCardScreen() {
  const user = useAuthStore((s) => s.user);
  const { data: portal, isLoading } = useQuery({
    queryKey: ['member-portal'],
    queryFn: memberService.getMyPortal,
    enabled: Boolean(user?.gymId),
  });

  if (!user?.gymId) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <AppHeader title="Digital Pass" />
          <AppEmptyState
            icon="qr-code-outline"
            title="No Gym Pass Yet"
            description="Link your account to a gym to unlock your digital membership card."
          />
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading) return <AppLoader message="Loading digital pass..." />;

  const activeSub = portal?.subscriptions?.[0];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppHeader title="Digital Pass" subtitle="Show QR at gym reception" />

        <AppCard style={styles.passCard}>
          <View style={styles.passTop}>
            <View>
              <Text style={styles.gymName}>{portal?.gym.name}</Text>
              <Text style={styles.memberName}>
                {user.firstName} {user.lastName}
              </Text>
            </View>
            <AppBadge
              label={activeSub?.status ?? portal?.status ?? 'ACTIVE'}
              tone={activeSub?.status === 'ACTIVE' ? 'success' : 'warning'}
            />
          </View>

          <View style={styles.qrBox}>
            {portal?.memberCode ? (
              <QRCode
                value={portal.memberCode}
                size={180}
                color={Colors.primaryText}
                backgroundColor={Colors.white}
              />
            ) : null}
          </View>

          <Text style={styles.codeLabel}>MEMBER CHECK-IN CODE</Text>
          <Text style={styles.codeValue}>{portal?.memberCode}</Text>

          <View style={styles.passFooter}>
            <Text style={styles.footerText}>
              Plan: {activeSub?.plan.name ?? 'None'}
            </Text>
            <Text style={styles.footerText}>
              Exp: {activeSub ? activeSub.endDate.slice(0, 10) : '—'}
            </Text>
          </View>
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl },
  passCard: {
    borderColor: Colors.primary,
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  passTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xl,
  },
  gymName: {
    ...Typography.label,
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  memberName: { ...Typography.h2, color: Colors.text, marginTop: 4 },
  qrBox: {
    backgroundColor: Colors.white,
    padding: Spacing.lg,
    borderRadius: Radii.xl,
    marginBottom: Spacing.xl,
  },
  codeLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  codeValue: {
    ...Typography.h1,
    color: Colors.text,
    marginTop: 4,
    marginBottom: Spacing.lg,
  },
  passFooter: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  footerText: { ...Typography.caption, color: Colors.textSecondary },
});
