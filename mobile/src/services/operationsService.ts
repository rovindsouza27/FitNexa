import { apiRequest } from './apiClient';

export type CheckInMethod = 'MANUAL' | 'QR_CODE';
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'ONLINE' | 'RAZORPAY';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export interface AttendanceRecord {
  id: string;
  checkInAt: string;
  checkInDate: string;
  method: CheckInMethod;
  member: {
    id: string;
    memberCode: string;
    user: { firstName: string; lastName: string };
  };
}

export interface AttendanceStats {
  date: string;
  todayCheckIns: number;
  totalActiveMembers: number;
}

export interface PaymentRecord {
  id: string;
  amount: string | number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  receiptNumber?: string | null;
  transactionRef?: string | null;
  paidAt?: string | null;
  createdAt: string;
  member: {
    id: string;
    memberCode: string;
    user: { firstName: string; lastName: string };
  };
}

export interface PaymentSummary {
  monthlyRevenue: number;
  monthlyPaymentsCount: number;
  pendingAmount: number;
  pendingCount: number;
}

export const attendanceService = {
  checkIn: (data: {
    memberCode?: string;
    memberId?: string;
    method?: CheckInMethod;
  }) =>
    apiRequest<AttendanceRecord>('/attendance/check-in', {
      method: 'POST',
      body: data,
    }),

  list: (date?: string) =>
    apiRequest<{ items: AttendanceRecord[] }>(
      `/attendance${date ? `?date=${date}` : ''}`,
    ),

  getStats: () => apiRequest<AttendanceStats>('/attendance/stats'),
};

export const paymentService = {
  create: (data: {
    memberId: string;
    amount: number;
    method: PaymentMethod;
    status?: PaymentStatus;
    transactionRef?: string;
    notes?: string;
  }) =>
    apiRequest<PaymentRecord>('/payments', {
      method: 'POST',
      body: data,
    }),

  list: () => apiRequest<{ items: PaymentRecord[] }>('/payments'),

  getSummary: () => apiRequest<PaymentSummary>('/payments/summary'),

  refund: (paymentId: string) =>
    apiRequest<PaymentRecord>(`/payments/${paymentId}/refund`, {
      method: 'POST',
      body: {},
    }),

  memberSubmitUpi: (data: { planId: string; transactionRef: string }) =>
    apiRequest<PaymentRecord>('/payments/member-submit', {
      method: 'POST',
      body: data,
    }),

  approve: (paymentId: string) =>
    apiRequest<PaymentRecord>(`/payments/${paymentId}/approve`, {
      method: 'POST',
    }),
};

