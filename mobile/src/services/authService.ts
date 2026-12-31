import type { AuthResponse, AuthUser, GymSummary } from '@/types/auth.types';
import { apiRequest } from './apiClient';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  gymSlug?: string;
}

export interface RegisterGymPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  gymName: string;
  gymPhone: string;
  address: string;
  city: string;
  state: string;
}

export const authService = {
  login: (data: LoginPayload) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: data,
      skipAuth: true,
    }),

  register: (data: RegisterPayload) =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: data,
      skipAuth: true,
    }),

  registerGym: (data: RegisterGymPayload) =>
    apiRequest<AuthResponse>('/auth/register-gym', {
      method: 'POST',
      body: data,
      skipAuth: true,
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      skipAuth: true,
    }),

  getMe: () => apiRequest<AuthUser>('/auth/me'),

  updateAvatar: (avatarUrl: string) =>
    apiRequest<AuthUser>('/auth/me/avatar', {
      method: 'PATCH',
      body: { avatarUrl },
    }),

  logout: () =>
    apiRequest<{ message: string }>('/auth/logout', { method: 'POST' }),
};

export interface GymStaffItem {
  id: string;
  position?: string | null;
  canRegisterMembers: boolean;
  canRecordPayments: boolean;
  isActive: boolean;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
  };
}

export interface AdminStats {
  totalGyms: number;
  activeGyms: number;
  suspendedGyms: number;
  totalMembers: number;
  totalUsers: number;
}

export const gymService = {
  getMyGym: () => apiRequest<GymSummary>('/gyms/me'),
  updateMyGym: (data: {
    upiId?: string;
    upiDisplayName?: string;
    logoUrl?: string;
  }) =>
    apiRequest<GymSummary>('/gyms/me', {
      method: 'PATCH',
      body: data,
    }),
  listStaff: () => apiRequest<GymStaffItem[]>('/gyms/staff'),
  addStaff: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
    position?: string;
  }) =>
    apiRequest<GymStaffItem>('/gyms/staff', {
      method: 'POST',
      body: data,
    }),
  updateStaff: (
    staffId: string,
    data: {
      canRegisterMembers?: boolean;
      canRecordPayments?: boolean;
      isActive?: boolean;
    },
  ) =>
    apiRequest<GymStaffItem>(`/gyms/staff/${staffId}`, {
      method: 'PATCH',
      body: data,
    }),
  getAdminStats: () => apiRequest<AdminStats>('/gyms/admin/stats'),
  listAllGyms: () =>
    apiRequest<{ items: Array<GymSummary & { city: string }> }>('/gyms'),
  updateGymStatus: (gymId: string, status: 'ACTIVE' | 'SUSPENDED') =>
    apiRequest<GymSummary>(`/gyms/${gymId}/status`, {
      method: 'PATCH',
      body: { status },
    }),
};

