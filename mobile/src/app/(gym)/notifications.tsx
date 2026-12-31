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
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/apiClient';
import { notificationService } from '@/services/phase7Service';

export default function GymNotificationsScreen() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['notifications-mine'],
    queryFn: notificationService.listMine,
  });

  const broadcastMutation = useMutation({
    mutationFn: notificationService.broadcast,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-mine'] });
      setTitle('');
      setBody('');
      setFormError(null);
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : 'Unable to send.');
    },
  });

  const readMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-mine'] });
    },
  });

  const handleSend = () => {
    if (!title.trim() || !body.trim()) {
      setFormError('Title and message are required.');
      return;
    }
    broadcastMutation.mutate({ title: title.trim(), body: body.trim() });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader
          title="Notifications"
          subtitle={`${data?.unreadCount ?? 0} unread`}
          showBack
          rightAction={
            <AppButton
              title="Broadcast"
              onPress={() => setModalOpen(true)}
              style={styles.addBtn}
            />
          }
        />

        {isLoading ? (
          <AppLoader message="Loading notifications..." />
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
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  if (!item.isRead) readMutation.mutate(item.id);
                }}
              >
                <AppCard style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.title}>{item.title}</Text>
                    <AppBadge
                      label={item.isRead ? 'READ' : 'NEW'}
                      tone={item.isRead ? 'neutral' : 'info'}
                    />
                  </View>
                  <Text style={styles.body}>{item.body}</Text>
                </AppCard>
              </Pressable>
            )}
            ListEmptyComponent={
              <AppEmptyState
                icon="notifications-outline"
                title="No Notifications"
                description="Send a broadcast announcement to all active gym members."
                actionLabel="Send Broadcast"
                onAction={() => setModalOpen(true)}
              />
            }
          />
        )}

        <AppModal
          visible={modalOpen}
          title="Broadcast to Active Members"
          onClose={() => setModalOpen(false)}
        >
          {formError ? <Text style={styles.error}>{formError}</Text> : null}
          <AppInput
            label="Title"
            placeholder="Holiday Hours"
            value={title}
            onChangeText={setTitle}
          />
          <AppInput
            label="Message"
            placeholder="Gym will operate 7 AM - 1 PM tomorrow."
            value={body}
            onChangeText={setBody}
            multiline
          />
          <AppButton
            title="Send to All Active Members"
            loading={broadcastMutation.isPending}
            onPress={handleSend}
          />
        </AppModal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  addBtn: { height: 40, paddingHorizontal: Spacing.md },
  card: { marginBottom: Spacing.md },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  title: { ...Typography.h3, color: Colors.text, flex: 1, marginRight: Spacing.sm },
  body: { ...Typography.body, color: Colors.textSecondary },
  error: { ...Typography.caption, color: Colors.error, marginBottom: Spacing.md },
});

