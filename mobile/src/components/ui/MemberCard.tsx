import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { AppBadge } from './AppBadge';
import { AppCard } from './AppCard';

interface MemberCardProps {
  name: string;
  memberCode: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  subtitle?: string;
  onPress?: () => void;
}

export function MemberCard({
  name,
  memberCode,
  status,
  subtitle,
  onPress,
}: MemberCardProps) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const tone =
    status === 'ACTIVE'
      ? 'success'
      : status === 'SUSPENDED'
        ? 'error'
        : 'warning';

  return (
    <Pressable onPress={onPress} disabled={!onPress}>
      <AppCard style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials || 'FM'}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.meta}>
            {memberCode}
            {subtitle ? ` • ${subtitle}` : ''}
          </Text>
        </View>
        <AppBadge label={status} tone={tone} />
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  avatarText: {
    ...Typography.bodyMedium,
    fontWeight: '700',
    color: Colors.primary,
  },
  info: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  name: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    color: Colors.text,
  },
  meta: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});

