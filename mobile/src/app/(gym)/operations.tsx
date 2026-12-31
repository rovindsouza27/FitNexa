import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { memberService } from '@/services/memberService';
import {
  attendanceService,
  paymentService,
  type PaymentMethod,
} from '@/services/operationsService';

type OpsTab = 'ATTENDANCE' | 'PAYMENTS';
const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'UPI', 'CARD', 'ONLINE'];

export default function GymOperationsScreen() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<OpsTab>('ATTENDANCE');
  const [memberCode, setMemberCode] = useState('');
  const [checkInFeedback, setCheckInFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [payError, setPayError] = useState<string | null>(null);

  const attendanceQuery = useQuery({
    queryKey: ['attendance-list'],
    queryFn: () => attendanceService.list(),
  });

  const paymentsQuery = useQuery({
    queryKey: ['payments-list'],
    queryFn: () => paymentService.list(),
  });

  const membersQuery = useQuery({
    queryKey: ['members-for-pay'],
    queryFn: () => memberService.list({ status: 'ACTIVE' }),
  });

  const checkInMutation = useMutation({
    mutationFn: (vars: { code: string; method?: 'MANUAL' | 'QR_CODE' }) =>
      attendanceService.checkIn({
        memberCode: vars.code,
        method: vars.method ?? 'MANUAL',
      }),
    onSuccess: (rec) => {
      setCheckInFeedback({
        type: 'success',
        text: `Checked in ${rec.member.user.firstName} (${rec.member.memberCode})`,
      });
      setMemberCode('');
      void queryClient.invalidateQueries({ queryKey: ['attendance-list'] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-stats'] });
    },
    onError: (err) => {
      setCheckInFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Check-in failed.',
      });
    },
  });

  const paymentMutation = useMutation({
    mutationFn: paymentService.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      void queryClient.invalidateQueries({ queryKey: ['payment-summary'] });
      setPayModalOpen(false);
      setAmount('');
      setPayError(null);
    },
    onError: (err) => {
      setPayError(
        err instanceof ApiError ? err.message : 'Unable to record payment.',
      );
    },
  });

  const approveMutation = useMutation({
    mutationFn: paymentService.approve,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      void queryClient.invalidateQueries({ queryKey: ['payment-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });

  const handleRecordPayment = () => {
    const parsed = Number(amount);
    if (!selectedMemberId) {
      setPayError('Select a member first.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setPayError('Enter a valid amount.');
      return;
    }
    paymentMutation.mutate({
      memberId: selectedMemberId,
      amount: parsed,
      method,
      status: 'COMPLETED',
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <AppHeader
          title="Operations"
          subtitle="Check-in & payment tracking"
          rightAction={
            activeTab === 'PAYMENTS' ? (
              <AppButton
                title="+ Payment"
                onPress={() => setPayModalOpen(true)}
                style={styles.smallBtn}
              />
            ) : undefined
          }
        />

        <View style={styles.segmentRow}>
          {(['ATTENDANCE', 'PAYMENTS'] as OpsTab[]).map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.segmentBtn, active && styles.segmentActive]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                >
                  {tab === 'ATTENDANCE' ? 'Attendance' : 'Payments'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'ATTENDANCE' ? (
          <>
            <AppCard style={styles.checkInCard}>
              <Text style={styles.sectionTitle}>Quick Member Check-In</Text>
              <AppInput
                placeholder="Enter member code (e.g. FC-12345)"
                autoCapitalize="characters"
                value={memberCode}
                onChangeText={setMemberCode}
              />
              {checkInFeedback ? (
                <Text
                  style={[
                    styles.feedbackText,
                    {
                      color:
                        checkInFeedback.type === 'success'
                          ? Colors.success
                          : Colors.error,
                    },
                  ]}
                >
                  {checkInFeedback.text}
                </Text>
              ) : null}
              <View style={styles.checkInActions}>
                <AppButton
                  title="Check In"
                  loading={checkInMutation.isPending}
                  disabled={!memberCode.trim()}
                  onPress={() =>
                    checkInMutation.mutate({
                      code: memberCode.trim(),
                      method: 'MANUAL',
                    })
                  }
                  style={{ flex: 1 }}
                />
                <AppButton
                  title="Scan QR"
                  variant="secondary"
                  onPress={async () => {
                    if (!permission?.granted) {
                      const res = await requestPermission();
                      if (!res.granted) return;
                    }
                    setScannerOpen(true);
                  }}
                  style={{ flex: 1 }}
                />
              </View>
            </AppCard>

            {attendanceQuery.isLoading ? (
              <AppLoader message="Loading attendance..." />
            ) : (
              <FlatList
                data={attendanceQuery.data?.items ?? []}
                keyExtractor={(item) => item.id}
                refreshControl={
                  <RefreshControl
                    refreshing={attendanceQuery.isRefetching}
                    onRefresh={() => void attendanceQuery.refetch()}
                    tintColor={Colors.primary}
                  />
                }
                renderItem={({ item }) => (
                  <AppCard style={styles.rowCard}>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text style={styles.rowTitle}>
                          {item.member.user.firstName} {item.member.user.lastName}
                        </Text>
                        <Text style={styles.rowMeta}>
                          {item.member.memberCode} •{' '}
                          {new Date(item.checkInAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>
                      <AppBadge label={item.method} tone="info" />
                    </View>
                  </AppCard>
                )}
                ListEmptyComponent={
                  <AppEmptyState
                    icon="qr-code-outline"
                    title="No Check-Ins Yet"
                    description="Check in a member using their code above."
                  />
                }
              />
            )}
          </>
        ) : paymentsQuery.isLoading ? (
          <AppLoader message="Loading payments..." />
        ) : (
          <FlatList
            data={paymentsQuery.data?.items ?? []}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={paymentsQuery.isRefetching}
                onRefresh={() => void paymentsQuery.refetch()}
                tintColor={Colors.primary}
              />
            }
            renderItem={({ item }) => (
              <AppCard style={styles.rowCard}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, marginRight: Spacing.sm }}>
                    <Text style={styles.rowTitle}>
                      {item.member.user.firstName} {item.member.user.lastName}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {item.method}
                      {item.receiptNumber ? ` • ${item.receiptNumber}` : ''}
                      {item.transactionRef ? ` • UTR: ${item.transactionRef}` : ''}
                    </Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.amount}>
                      ₹{Number(item.amount).toLocaleString('en-IN')}
                    </Text>
                    <AppBadge
                      label={item.status}
                      tone={
                        item.status === 'COMPLETED'
                          ? 'success'
                          : item.status === 'REFUNDED'
                            ? 'error'
                            : 'warning'
                      }
                    />
                  </View>
                </View>
                {item.status === 'PENDING' ? (
                  <AppButton
                    title="Approve & Activate Plan"
                    loading={approveMutation.isPending}
                    onPress={() => approveMutation.mutate(item.id)}
                    style={{ marginTop: Spacing.md, height: 40 }}
                  />
                ) : null}
              </AppCard>
            )}
            ListEmptyComponent={
              <AppEmptyState
                icon="cash-outline"
                title="No Payments Recorded"
                description="Record your first cash or UPI payment."
                actionLabel="Record Payment"
                onAction={() => setPayModalOpen(true)}
              />
            }
          />
        )}

        <AppModal
          visible={payModalOpen}
          title="Record Payment"
          onClose={() => setPayModalOpen(false)}
        >
          {payError ? <Text style={styles.errorText}>{payError}</Text> : null}

          <Text style={styles.modalLabel}>Select Member</Text>
          <View style={styles.memberList}>
            {(membersQuery.data?.items ?? []).slice(0, 6).map((m) => {
              const selected = selectedMemberId === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setSelectedMemberId(m.id)}
                  style={[styles.chip, selected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextActive,
                    ]}
                  >
                    {m.user.firstName} ({m.memberCode})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <AppInput
            label="Amount (INR)"
            placeholder="1500"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={styles.modalLabel}>Payment Method</Text>
          <View style={styles.memberList}>
            {PAYMENT_METHODS.map((pm) => {
              const selected = method === pm;
              return (
                <Pressable
                  key={pm}
                  onPress={() => setMethod(pm)}
                  style={[styles.chip, selected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextActive,
                    ]}
                  >
                    {pm}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <AppButton
            title="Save Payment"
            loading={paymentMutation.isPending}
            onPress={handleRecordPayment}
          />
        </AppModal>

        <AppModal
          visible={scannerOpen}
          title="Scan Member QR Pass"
          onClose={() => setScannerOpen(false)}
        >
          <View style={styles.scannerBox}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => {
                if (!scannerOpen) return;
                setScannerOpen(false);
                checkInMutation.mutate({ code: data.trim(), method: 'QR_CODE' });
              }}
            />
          </View>
        </AppModal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  smallBtn: { height: 40, paddingHorizontal: Spacing.md },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: 4,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  segmentActive: { backgroundColor: Colors.primary },
  segmentText: { ...Typography.bodyMedium, color: Colors.textSecondary },
  segmentTextActive: { color: Colors.primaryText, fontWeight: '700' },
  checkInCard: { marginBottom: Spacing.lg },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
  },
  feedbackText: { ...Typography.caption, marginBottom: Spacing.sm },
  rowCard: { marginBottom: Spacing.sm },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowTitle: { ...Typography.bodyMedium, fontWeight: '600', color: Colors.text },
  rowMeta: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  amount: { ...Typography.h3, color: Colors.primary },
  modalLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  memberList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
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
  errorText: { ...Typography.caption, color: Colors.error, marginBottom: Spacing.sm },
  checkInActions: { flexDirection: 'row', gap: Spacing.sm },
  scannerBox: {
    height: 260,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.background,
  },
});

