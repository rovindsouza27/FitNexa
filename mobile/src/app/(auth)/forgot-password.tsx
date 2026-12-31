import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { AppButton, AppCard, AppHeader, AppInput } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { authService } from '@/services/authService';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

type ForgotForm = z.infer<typeof forgotSchema>;

export default function ForgotPasswordScreen() {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotForm) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await authService.forgotPassword(values.email);
      setStatusMessage(res.message);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to send reset request.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <AppHeader
          title="Reset Password"
          subtitle="We will send reset instructions to your email"
          showBack
        />

        {statusMessage ? (
          <AppCard style={styles.successCard}>
            <Text style={styles.successText}>{statusMessage}</Text>
          </AppCard>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <AppInput
              label="Account Email"
              placeholder="you@gym.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.email?.message}
            />
          )}
        />

        <AppButton
          title="Send Reset Link"
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xxl },
  successCard: {
    borderColor: Colors.success,
    marginBottom: Spacing.lg,
  },
  successText: { ...Typography.body, color: Colors.success },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: 10,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: { ...Typography.caption, color: Colors.error },
});

