import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { AppButton, AppHeader, AppInput } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';

const registerGymSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  gymName: z.string().min(2, 'Gym name is required'),
  gymPhone: z.string().min(7, 'Gym phone is required'),
  address: z.string().min(3, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
});

type RegisterGymForm = z.infer<typeof registerGymSchema>;

export default function RegisterGymScreen() {
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterGymForm>({
    resolver: zodResolver(registerGymSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      gymName: '',
      gymPhone: '',
      address: '',
      city: '',
      state: '',
    },
  });

  const onSubmit = async (values: RegisterGymForm) => {
    setServerError(null);
    try {
      const res = await authService.registerGym(values);
      await setSession(res.accessToken, res.user);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Gym registration failed.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <AppHeader
            title="Register Your Gym"
            subtitle="Set up your gym workspace and owner account"
            showBack
          />

          {serverError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{serverError}</Text>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Owner Details</Text>

          <Controller
            control={control}
            name="firstName"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="First Name"
                placeholder="Rovin"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.firstName?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="lastName"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Last Name"
                placeholder="DSouza"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.lastName?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Owner Email"
                placeholder="owner@ironpulse.in"
                autoCapitalize="none"
                keyboardType="email-address"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Password"
                placeholder="Minimum 8 characters"
                isPassword
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.password?.message}
              />
            )}
          />

          <Text style={styles.sectionTitle}>Gym Details</Text>

          <Controller
            control={control}
            name="gymName"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Gym Name"
                placeholder="Iron Pulse Fitness"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.gymName?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="gymPhone"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Gym Phone"
                placeholder="+91 9876543210"
                keyboardType="phone-pad"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.gymPhone?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Address"
                placeholder="12 MG Road, Indiranagar"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.address?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="city"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="City"
                placeholder="Bengaluru"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.city?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="state"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="State"
                placeholder="Karnataka"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.state?.message}
              />
            )}
          />

          <AppButton
            title="Create Gym Workspace"
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            style={styles.submitBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  container: { padding: Spacing.xxl, paddingBottom: Spacing.xxxl },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.primary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: 10,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: { ...Typography.caption, color: Colors.error },
  submitBtn: { marginTop: Spacing.sm },
});

