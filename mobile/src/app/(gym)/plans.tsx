import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppEmptyState,
  AppErrorState,
  AppHeader,
  AppInput,
  AppLoader,
  AppModal,
} from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import {
  membershipService,
  type PlanDurationType,
} from '@/services/memberService';

const createPlanSchema = z.object({
  name: z.string().min(2, 'Plan name is required'),
  durationType: z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM']),
  durationDays: z.string().min(1, 'Duration days is required'),
  price: z.string().min(1, 'Price is required'),
});

type CreatePlanForm = z.infer<typeof createPlanSchema>;

const DURATION_PRESETS: Array<{
  label: string;
  type: PlanDurationType;
  days: string;
}> = [
  { label: 'Monthly', type: 'MONTHLY', days: '30' },
  { label: 'Quarterly', type: 'QUARTERLY', days: '90' },
  { label: 'Yearly', type: 'YEARLY', days: '365' },
  { label: 'Custom', type: 'CUSTOM', days: '45' },
];

export default function GymPlansScreen() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: plans, isLoading, isError, error, refetch, isRefetching } =
    useQuery({
      queryKey: ['membership-plans'],
      queryFn: () => membershipService.listPlans(false),
    });

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreatePlanForm>({
    resolver: zodResolver(createPlanSchema),
    defaultValues: {
      name: '',
      durationType: 'MONTHLY',
      durationDays: '30',
      price: '',
    },
  });

  const selectedType = watch('durationType');

  const createPlanMutation = useMutation({
    mutationFn: membershipService.createPlan,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['membership-plans'] });
      void queryClient.invalidateQueries({ queryKey: ['my-gym'] });
      reset();
      setFormError(null);
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiError ? err.message : 'Unable to create plan.',
      );
    },
  });

  const onSubmit = (vals: CreatePlanForm) => {
    const durationDays = Number(vals.durationDays);
    const price = Number(vals.price);
    if (!Number.isFinite(durationDays) || durationDays < 1) {
      setFormError('Duration days must be at least 1.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Enter a valid price.');
      return;
    }
    createPlanMutation.mutate({
      name: vals.name,
      durationType: vals.durationType,
      durationDays,
      price,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader
          title="Plans"
          subtitle="Membership pricing & durations"
          rightAction={
            <AppButton
              title="+ Plan"
              onPress={() => setModalOpen(true)}
              style={styles.addBtn}
            />
          }
        />

        {isLoading ? (
          <AppLoader message="Loading plans..." />
        ) : isError ? (
          <AppErrorState
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => void refetch()}
          />
        ) : (
          <FlatList
            data={plans ?? []}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={Colors.primary}
              />
            }
            renderItem={({ item }) => (
              <AppCard style={styles.planCard}>
                <View style={styles.planRow}>
                  <View style={styles.planInfo}>
                    <Text style={styles.planName}>{item.name}</Text>
                    <Text style={styles.planMeta}>
                      {item.durationType} • {item.durationDays} days
                    </Text>
                  </View>
                  <View style={styles.priceCol}>
                    <Text style={styles.planPrice}>
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </Text>
                    <AppBadge
                      label={item.isActive ? 'ACTIVE' : 'INACTIVE'}
                      tone={item.isActive ? 'success' : 'neutral'}
                    />
                  </View>
                </View>
              </AppCard>
            )}
            ListEmptyComponent={
              <AppEmptyState
                icon="card-outline"
                title="No Membership Plans Yet"
                description="Create monthly, quarterly, or yearly plans to assign to members."
                actionLabel="Create Plan"
                onAction={() => setModalOpen(true)}
              />
            }
          />
        )}

        <AppModal
          visible={modalOpen}
          title="Create Membership Plan"
          onClose={() => setModalOpen(false)}
        >
          {formError ? (
            <Text style={styles.formError}>{formError}</Text>
          ) : null}

          <View style={styles.presetRow}>
            {DURATION_PRESETS.map((preset) => {
              const active = selectedType === preset.type;
              return (
                <Pressable
                  key={preset.type}
                  onPress={() => {
                    setValue('durationType', preset.type);
                    setValue('durationDays', preset.days);
                  }}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Plan Name"
                placeholder="Pro Monthly"
                value={value}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="durationDays"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Duration (Days)"
                keyboardType="numeric"
                value={value}
                onChangeText={onChange}
                error={errors.durationDays?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="price"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Price (INR)"
                placeholder="1500"
                keyboardType="numeric"
                value={value}
                onChangeText={onChange}
                error={errors.price?.message}
              />
            )}
          />

          <AppButton
            title="Save Plan"
            loading={createPlanMutation.isPending}
            onPress={handleSubmit(onSubmit)}
          />
        </AppModal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  addBtn: { height: 40, paddingHorizontal: Spacing.lg },
  planCard: { marginBottom: Spacing.md },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planInfo: { flex: 1, marginRight: Spacing.md },
  planName: { ...Typography.h3, color: Colors.text },
  planMeta: { ...Typography.caption, color: Colors.textSecondary, marginTop: 4 },
  priceCol: { alignItems: 'flex-end', gap: Spacing.xs },
  planPrice: { ...Typography.h2, color: Colors.primary },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: { ...Typography.label, color: Colors.textSecondary },
  chipTextActive: { color: Colors.primaryText },
  formError: {
    ...Typography.caption,
    color: Colors.error,
    marginBottom: Spacing.md,
  },
});

