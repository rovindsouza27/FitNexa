export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'GYM_OWNER'
  | 'GYM_STAFF'
  | 'GYM_MEMBER';

export type GymStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  gymId: string | null;
}

export interface GymSummary {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  logoUrl?: string | null;
  upiId?: string | null;
  upiDisplayName?: string | null;
  status: GymStatus;
  _count?: {
    members: number;
    staff: number;
    membershipPlans: number;
  };
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  gym?: GymSummary;
}

