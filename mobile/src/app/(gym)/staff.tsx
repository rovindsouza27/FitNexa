import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppEmptyState,
  AppHeader,
  AppInput,
  AppLoader,
  AppModal,
} from '@/components/ui';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { gymService } from '@/services/authService';

export default function GymStaffScreen() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [position, setPosition] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: staff, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['gym-staff'],
    queryFn: gymService.listStaff,
  });

  const addMutation = useMutation({
    mutationFn: gymService.addStaff,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['gym-staff'] });
      void queryClient.invalidateQueries({ queryKey: ['my-gym'] });
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      setPosition('');
      setFormError(null);
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : 'Unable to add staff.');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (vars: {
      staffId: string;
      data: {
        canRegisterMembers?: boolean;
        canRecordPayments?: boolean;
        isActive?: boolean;
      };
    }) => gymService.updateStaff(vars.staffId, vars.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['gym-staff'] });
    },
  });

  const handleSave = () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || password.length < 8) {
      setFormError('Fill all required fields (password min 8 chars).');
      return;
    }
    addMutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password,
      position: position.trim() || undefined,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader
          title="Staff"
          subtitle="Manage desk access & permissions"
          showBack
          rightAction={
            <AppButton
              title="+ Add"
              onPress={() => setModalOpen(true)}
              style={styles.addBtn}
            />
          }
        />

        {isLoading ? (
          <AppLoader message="Loading staff..." />
        ) : (
          <FlatList
            data={staff ?? []}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={Colors.primary}
              />
            }
            renderItem={({ item }) => (
              <AppCard style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.info}>
                    <Text style={styles.name}>
                      {item.user.firstName} {item.user.lastName}
                    </Text>
                    <Text style={styles.meta}>
                      {item.position || 'Staff'} • {item.user.email}
                    </Text>
                  </View>
                  <AppBadge
                    label={item.isActive ? 'ACTIVE' : 'INACTIVE'}
                    tone={item.isActive ? 'success' : 'error'}
                  />
                </View>

                <View style={styles.permRow}>
                  <Pressable
                    onPress={() =>
                      toggleMutation.mutate({
                        staffId: item.id,
                        data: { canRegisterMembers: !item.canRegisterMembers },
                      })
                    }
                    style={[
                      styles.chip,
                      item.canRegisterMembers && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        item.canRegisterMembers && styles.chipTextActive,
                      ]}
                    >
                      Register Members
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      toggleMutation.mutate({
                        staffId: item.id,
                        data: { canRecordPayments: !item.canRecordPayments },
                      })
                    }
                    style={[
                      styles.chip,
                      item.canRecordPayments && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        item.canRecordPayments && styles.chipTextActive,
                      ]}
                    >
                      Record Payments
                    </Text>
                  </Pressable>
                </View>
              </AppCard>
            )}
            ListEmptyComponent={
              <AppEmptyState
                icon="person-add-outline"
                title="No Staff Added"
                description="Add reception or coaching staff and control their permissions."
                actionLabel="Add Staff"
                onAction={() => setModalOpen(true)}
              />
            }
          />
        )}

        <AppModal
          visible={modalOpen}
          title="Add Staff Member"
          onClose={() => setModalOpen(false)}
        >
          {formError ? <Text style={styles.error}>{formError}</Text> : null}
          <AppInput
            label="First Name"
            placeholder="Karan"
            value={firstName}
            onChangeText={setFirstName}
          />
          <AppInput
            label="Last Name"
            placeholder="Mehta"
            value={lastName}
            onChangeText={setLastName}
          />
          <AppInput
            label="Email"
            placeholder="karan@gym.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <AppInput
            label="Initial Password"
            placeholder="Minimum 8 characters"
            isPassword
            value={password}
            onChangeText={setPassword}
          />
          <AppInput
            label="Position (Optional)"
            placeholder="Front Desk Manager"
            value={position}
            onChangeText={setPosition}
          />
          <AppButton
            title="Create Staff Account"
            loading={addMutation.isPending}
            onPress={handleSave}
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
  card: { marginBottom: Spacing.md, gap: Spacing.md },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  info: { flex: 1, marginRight: Spacing.sm },
  name: { ...Typography.h3, color: Colors.text },
  meta: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  permRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { ...Typography.label, color: Colors.textSecondary },
  chipTextActive: { color: Colors.primaryText },
  error: { ...Typography.caption, color: Colors.error, marginBottom: Spacing.md },
});

