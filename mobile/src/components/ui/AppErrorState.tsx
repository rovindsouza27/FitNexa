import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { AppButton } from './AppButton';

interface AppErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function AppErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
}: AppErrorStateProps) {
  return (
    <View style={styles.container}>
      <Ionicons name="alert-circle-outline" size={42} color={Colors.error} />
      <Text style={styles.title}>Unable to Load</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <AppButton
          title="Retry"
          variant="outline"
          onPress={onRetry}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
    marginTop: Spacing.md,
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  button: {
    marginTop: Spacing.lg,
  },
});

