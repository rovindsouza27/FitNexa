import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';

type BadgeTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface AppBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_COLORS: Record<BadgeTone, { bg: string; text: string }> = {
  success: { bg: 'rgba(34, 197, 94, 0.16)', text: Colors.success },
  warning: { bg: 'rgba(245, 158, 11, 0.16)', text: Colors.warning },
  error: { bg: 'rgba(239, 68, 68, 0.16)', text: Colors.error },
  info: { bg: 'rgba(37, 99, 235, 0.22)', text: '#60A5FA' },
  neutral: { bg: Colors.surfaceElevated, text: Colors.textSecondary },
};

export function AppBadge({ label, tone = 'neutral' }: AppBadgeProps) {
  const palette = TONE_COLORS[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
  },
  text: {
    ...Typography.label,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});

