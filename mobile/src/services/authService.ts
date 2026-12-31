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

  logout: () =>
    apiRequest<{ message: string }>('/auth/logout', { method: 'POST' }),
};

export const gymService = {
  getMyGym: () => apiRequest<GymSummary>('/gyms/me'),
};

