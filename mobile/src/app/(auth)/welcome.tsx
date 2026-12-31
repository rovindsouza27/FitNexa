import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton, AppCard } from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <View style={styles.logoBadge}>
            <Ionicons name="barbell" size={32} color={Colors.primaryText} />
          </View>
          <Text style={styles.title}>FitCore</Text>
          <Text style={styles.subtitle}>
            Run your gym operations, memberships, attendance, and payments from
            one modern platform.
          </Text>
        </View>

        <AppCard style={styles.featureCard}>
          <View style={styles.featureRow}>
            <Ionicons name="shield-checkmark" size={20} color={Colors.primary} />
            <Text style={styles.featureText}>
              Isolated multi-gym workspaces & role-based access
            </Text>
          </View>
          <View style={styles.featureRow}>
            <Ionicons name="qr-code" size={20} color={Colors.primary} />
            <Text style={styles.featureText}>
              Digital member passes & fast QR attendance
            </Text>
          </View>
          <View style={styles.featureRow}>
            <Ionicons name="stats-chart" size={20} color={Colors.primary} />
            <Text style={styles.featureText}>
              Real-time revenue, renewals & member tracking
            </Text>
          </View>
        </AppCard>

        <View style={styles.actions}>
          <AppButton
            title="Sign In"
            onPress={() => router.push('/(auth)/login')}
          />
          <AppButton
            title="Register My Gym"
            variant="secondary"
            onPress={() => router.push('/(auth)/register-gym')}
          />
          <AppButton
            title="Join as Member"
            variant="outline"
            onPress={() => router.push('/(auth)/register')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Spacing.xxl,
  },
  hero: {
    marginTop: Spacing.xl,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: Radii.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.h1,
    fontSize: 34,
    lineHeight: 40,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  featureCard: {
    gap: Spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  featureText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  actions: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
});

