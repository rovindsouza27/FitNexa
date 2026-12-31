import { apiRequest } from './apiClient';

export interface TrainerItem {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  specialization?: string | null;
  isActive: boolean;
  _count?: { assignedMembers: number; workoutPlans: number };
}

export interface ReportsOverview {
  members: { total: number; active: number; newThisMonth: number };
  revenue: {
    monthlyTotal: number;
    monthlyCount: number;
    byMethod: Array<{ method: string; total: number; count: number }>;
  };
  attendance: { last7DaysTotal: number };
  expiringSubscriptions: Array<{
    id: string;
    endDate: string;
    plan: { name: string };
    member: {
      id: string;
      memberCode: string;
      user: { firstName: string; lastName: string };
    };
  }>;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export const trainerService = {
  list: () => apiRequest<TrainerItem[]>('/trainers'),
  create: (data: {
    name: string;
    specialization?: string;
    phone?: string;
    email?: string;
  }) =>
    apiRequest<TrainerItem>('/trainers', {
      method: 'POST',
      body: data,
    }),
};

export const reportService = {
  getOverview: () => apiRequest<ReportsOverview>('/reports/overview'),
};

export const notificationService = {
  listMine: () =>
    apiRequest<{ items: NotificationItem[]; unreadCount: number }>(
      '/notifications',
    ),
  broadcast: (data: { title: string; body: string }) =>
    apiRequest<{ sentCount: number }>('/notifications', {
      method: 'POST',
      body: data,
    }),
  markAsRead: (id: string) =>
    apiRequest<NotificationItem>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),
};

