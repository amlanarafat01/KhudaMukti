export type UserRole = 'ADMIN' | 'DONOR' | 'RECEIVER' | 'VOLUNTEER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  address?: string | null;
  age?: number | null;
  isBangladeshi?: boolean | null;
  gender?: string | null;
  createdAt?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  durationMs?: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta: Partial<PaginationMeta> & Record<string, unknown>;
}

export interface ApiErrorBody {
  success: false;
  statusCode: number;
  message: string | string[];
  path: string;
  timestamp: string;
}

export type DeliveryStatus = 'OPEN' | 'ACCEPTED' | 'PICKED_UP' | 'DELIVERED' | 'CANCELLED';

export interface ListingSummary {
  id: number;
  title?: string;
  description?: string;
  pickupAddress?: string;
  unit?: string;
  donorId?: string;
  status?: string;
  expiresAt?: string;
}

export interface ClaimSummary {
  id: number;
  listingId: number;
  receiverId: string;
  quantity: number;
  status: string;
  cancelReason?: string | null;
  createdAt?: string;
  listing?: ListingSummary;
  receiver?: Partial<AuthUser>;
}

export interface Delivery {
  id: number;
  claimId: number;
  volunteerId: string | null;
  status: DeliveryStatus;
  pickedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  claim?: ClaimSummary | null;
  volunteer?: Partial<AuthUser> | null;
}

export interface Review {
  id: number;
  claimId: number;
  receiverId: string;
  donorId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  receiver?: Partial<AuthUser> | null;
  donor?: Partial<AuthUser> | null;
}

export interface AuditLog {
  id: number;
  userId: string | null;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | string;
  entity: string;
  entityId: string | null;
  oldValue: unknown;
  newValue: unknown;
  ip: string | null;
  createdAt: string;
}

export interface DemoAccount {
  label: string;
  role: UserRole;
  email: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    label: 'Volunteer',
    role: 'VOLUNTEER',
    email: 'volunteer@khudamukti.test',
    description: 'Open deliveries dekho, accept koro & status update koro',
  },
  {
    label: 'Receiver',
    role: 'RECEIVER',
    email: 'receiver@khudamukti.test',
    description: 'Delivered food er donor ke review dao, edit & delete koro',
  },
  {
    label: 'Admin',
    role: 'ADMIN',
    email: 'admin@khudamukti.test',
    description: 'Audit logs dekho, manual delivery create/delete & review moderate koro',
  },
  {
    label: 'Donor',
    role: 'DONOR',
    email: 'donor@khudamukti.test',
    description: 'Tomar donor reviews browse & read koro',
  },
];
