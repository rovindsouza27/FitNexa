import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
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
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { trainerService } from '@/services/phase7Service';

export default function GymTrainersScreen() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: trainers, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['trainers'],
    queryFn: trainerService.list,
  });

  const createMutation = useMutation({
    mutationFn: trainerService.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainers'] });
      setName('');
      setSpecialization('');
      setPhone('');
      setFormError(null);
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : 'Unable to add trainer.');
    },
  });

  const handleSave = () => {
    if (!name.trim()) {
      setFormError('Trainer name is required.');
      return;
    }
    createMutation.mutate({
      name: name.trim(),
      specialization: specialization.trim() || undefined,
      phone: phone.trim() || undefined,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader
          title="Trainers"
          subtitle="Coaching staff & assignments"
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
          <AppLoader message="Loading trainers..." />
        ) : (
          <FlatList
            data={trainers ?? []}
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
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.meta}>
                      {item.specialization || 'General Fitness'} •{' '}
                      {item._count?.assignedMembers ?? 0} members
                    </Text>
                  </View>
                  <AppBadge
                    label={item.isActive ? 'ACTIVE' : 'INACTIVE'}
                    tone={item.isActive ? 'success' : 'neutral'}
                  />
                </View>
              </AppCard>
            )}
            ListEmptyComponent={
              <AppEmptyState
                icon="barbell-outline"
                title="No Trainers Added"
                description="Add your gym trainers to assign members and workout plans."
                actionLabel="Add Trainer"
                onAction={() => setModalOpen(true)}
              />
            }
          />
        )}

        <AppModal
          visible={modalOpen}
          title="Add Trainer"
          onClose={() => setModalOpen(false)}
        >
          {formError ? <Text style={styles.error}>{formError}</Text> : null}
          <AppInput
            label="Full Name"
            placeholder="Vikram Singh"
            value={name}
            onChangeText={setName}
          />
          <AppInput
            label="Specialization"
            placeholder="Strength & Conditioning"
            value={specialization}
            onChangeText={setSpecialization}
          />
          <AppInput
            label="Phone"
            placeholder="+91 9876543215"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          <AppButton
            title="Save Trainer"
            loading={createMutation.isPending}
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
  card: { marginBottom: Spacing.md },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  info: { flex: 1, marginRight: Spacing.md },
  name: { ...Typography.h3, color: Colors.text },
  meta: { ...Typography.caption, color: Colors.textSecondary, marginTop: 4 },
  error: { ...Typography.caption, color: Colors.error, marginBottom: Spacing.md },
});

