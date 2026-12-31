import { apiRequest } from './apiClient';

export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type PlanDurationType = 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM';
export type SubscriptionStatus =
  | 'ACTIVE'
  | 'EXPIRED'
  | 'PENDING'
  | 'FROZEN'
  | 'CANCELLED';

export interface GymMemberItem {
  id: string;
  gymId: string;
  memberCode: string;
  status: MemberStatus;
  phone?: string | null;
  address?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
  };
  subscriptions?: Array<{
    id: string;
    startDate: string;
    endDate: string;
    status: SubscriptionStatus;
    plan: {
      id: string;
      name: string;
      price?: string | number;
      durationDays?: number;
    };
  }>;
}

export interface MembershipPlan {
  id: string;
  name: string;
  description?: string | null;
  durationType: PlanDurationType;
  durationDays: number;
  price: string | number;
  currency: string;
  isActive: boolean;
}

export const memberService = {
  list: (params?: { q?: string; status?: MemberStatus }) => {
    const search = new URLSearchParams();
    if (params?.q) search.set('q', params.q);
    if (params?.status) search.set('status', params.status);
    const qs = search.toString();
    return apiRequest<{
      items: GymMemberItem[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(`/members${qs ? `?${qs}` : ''}`);
  },

  getById: (id: string) => apiRequest<GymMemberItem>(`/members/${id}`),

  getMyPortal: () =>
    apiRequest<{
      id: string;
      memberCode: string;
      status: MemberStatus;
      joinedAt: string;
      gym: {
        id: string;
        name: string;
        slug: string;
        city: string;
        phone: string;
        upiId?: string | null;
        upiDisplayName?: string | null;
        membershipPlans?: Array<{
          id: string;
          name: string;
          durationType: PlanDurationType;
          durationDays: number;
          price: string | number;
        }>;
      };
      assignedTrainer?: {
        id: string;
        name: string;
        specialization?: string | null;
        phone?: string | null;
      } | null;
      subscriptions: Array<{
        id: string;
        startDate: string;
        endDate: string;
        status: SubscriptionStatus;
        plan: { id: string; name: string; durationDays: number; price: string | number };
      }>;
      attendances: Array<{
        id: string;
        checkInAt: string;
        method: string;
      }>;
      payments: Array<{
        id: string;
        amount: string | number;
        method: string;
        status: string;
        receiptNumber?: string | null;
        createdAt: string;
      }>;
      workoutPlans: Array<{
        id: string;
        title: string;
        description?: string | null;
        exercises?: Array<Record<string, unknown>>;
        trainer?: { id: string; name: string } | null;
      }>;
    }>('/members/me/portal'),

  create: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
  }) =>
    apiRequest<GymMemberItem>('/members', {
      method: 'POST',
      body: data,
    }),

  deactivate: (id: string) =>
    apiRequest<GymMemberItem>(`/members/${id}`, { method: 'DELETE' }),
};

export const membershipService = {
  listPlans: (activeOnly = false) =>
    apiRequest<MembershipPlan[]>(
      `/memberships/plans${activeOnly ? '?activeOnly=true' : ''}`,
    ),

  createPlan: (data: {
    name: string;
    description?: string;
    durationType: PlanDurationType;
    durationDays: number;
    price: number;
  }) =>
    apiRequest<MembershipPlan>('/memberships/plans', {
      method: 'POST',
      body: data,
    }),

  assignSubscription: (data: { memberId: string; planId: string }) =>
    apiRequest('/memberships/subscriptions', {
      method: 'POST',
      body: data,
    }),

  renewSubscription: (subscriptionId: string) =>
    apiRequest(`/memberships/subscriptions/${subscriptionId}/renew`, {
      method: 'POST',
    }),

  freezeSubscription: (subscriptionId: string) =>
    apiRequest(`/memberships/subscriptions/${subscriptionId}/freeze`, {
      method: 'POST',
      body: {},
    }),
};

