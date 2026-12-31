import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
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
  AppButton,
  AppEmptyState,
  AppErrorState,
  AppHeader,
  AppInput,
  AppLoader,
  AppModal,
  MemberCard,
} from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { memberService, type MemberStatus } from '@/services/memberService';

const addMemberSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
});

type AddMemberForm = z.infer<typeof addMemberSchema>;

const FILTERS: Array<{ label: string; value?: MemberStatus }> = [
  { label: 'All', value: undefined },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' },
];

export default function GymMembersScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<MemberStatus | undefined>(
    undefined,
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['members', search, statusFilter],
    queryFn: () =>
      memberService.list({
        q: search.trim() || undefined,
        status: statusFilter,
      }),
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddMemberForm>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: memberService.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['members'] });
      void queryClient.invalidateQueries({ queryKey: ['my-gym'] });
      reset();
      setFormError(null);
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiError ? err.message : 'Unable to add member.',
      );
    },
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader
          title="Members"
          subtitle={`${data?.meta.total ?? 0} registered`}
          rightAction={
            <AppButton
              title="+ Add"
              onPress={() => setModalOpen(true)}
              style={styles.addBtn}
            />
          }
        />

        <AppInput
          placeholder="Search name, email, phone, code..."
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />

        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = f.value === statusFilter;
            return (
              <Pressable
                key={f.label}
                onPress={() => setStatusFilter(f.value)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <AppLoader message="Loading members..." />
        ) : isError ? (
          <AppErrorState
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => void refetch()}
          />
        ) : (
          <FlatList
            data={data?.items ?? []}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={Colors.primary}
              />
            }
            renderItem={({ item }) => {
              const latestPlan = item.subscriptions?.[0]?.plan?.name;
              return (
                <MemberCard
                  name={`${item.user.firstName} ${item.user.lastName}`}
                  memberCode={item.memberCode}
                  status={item.status}
                  subtitle={latestPlan ?? 'No active plan'}
                  onPress={() => router.push(`/(gym)/member/${item.id}`)}
                />
              );
            }}
            ListEmptyComponent={
              <AppEmptyState
                icon="people-outline"
                title="No Members Found"
                description="Add your first gym member or adjust your search filters."
                actionLabel="Add Member"
                onAction={() => setModalOpen(true)}
              />
            }
          />
        )}

        <AppModal
          visible={modalOpen}
          title="Add Gym Member"
          onClose={() => setModalOpen(false)}
        >
          {formError ? (
            <Text style={styles.formError}>{formError}</Text>
          ) : null}

          <Controller
            control={control}
            name="firstName"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="First Name"
                placeholder="Priya"
                value={value}
                onChangeText={onChange}
                error={errors.firstName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="lastName"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Last Name"
                placeholder="Nair"
                value={value}
                onChangeText={onChange}
                error={errors.lastName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Email"
                placeholder="priya@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={value}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Phone"
                placeholder="+91 9876543210"
                keyboardType="phone-pad"
                value={value}
                onChangeText={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="emergencyContactName"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Emergency Contact Name"
                placeholder="Rohan Nair"
                value={value}
                onChangeText={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="emergencyContactPhone"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Emergency Contact Phone"
                placeholder="+91 9876543299"
                keyboardType="phone-pad"
                value={value}
                onChangeText={onChange}
              />
            )}
          />

          <AppButton
            title="Register Member"
            loading={createMutation.isPending}
            onPress={handleSubmit((vals) => createMutation.mutate(vals))}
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
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    ...Typography.label,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.primaryText,
  },
  formError: {
    ...Typography.caption,
    color: Colors.error,
    marginBottom: Spacing.md,
  },
});
