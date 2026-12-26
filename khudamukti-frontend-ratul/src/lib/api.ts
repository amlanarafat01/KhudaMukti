import type {
  ApiEnvelope,
  AuditLog,
  AuthUser,
  ClaimSummary,
  Delivery,
  DeliveryStatus,
  PaginationMeta,
  Review,
  ReviewSummary,
  UserRole,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api/proxy';
const TOKEN_KEY = 'km_access_token';

type UnauthorizedListener = () => void;
let onUnauthorized: UnauthorizedListener | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedListener | null): void {
  onUnauthorized = handler;
}

export class ApiError extends Error {
  statusCode: number;
  path?: string;
  timestamp?: string;

  constructor(message: string, statusCode: number, path?: string, timestamp?: string) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.path = path;
    this.timestamp = timestamp;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null,
): Promise<ApiEnvelope<T>> {
  const token = tokenOverride !== undefined ? tokenOverride : getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(
      'Unable to reach the backend API. Make sure the NestJS server is running on localhost:3000.',
      0,
      path,
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    const err = payload as {
      message?: string | string[];
      statusCode?: number;
      path?: string;
      timestamp?: string;
    } | null;
    const statusCode = err?.statusCode ?? response.status;
    const rawMsg = err?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || `Request failed with status ${statusCode}`;

    // Auto-clear expired sessions on 401 for non-auth routes
    if (statusCode === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      setStoredToken(null);
      if (onUnauthorized) onUnauthorized();
    }

    throw new ApiError(msg, statusCode, err?.path ?? path, err?.timestamp);
  }

  if (payload && typeof payload === 'object' && 'success' in (payload as object)) {
    return payload as ApiEnvelope<T>;
  }

  return {
    success: true,
    message: 'Request successful',
    data: payload as T,
    meta: {},
  };
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
  durationMs?: number;
}

function toPaginated<T>(
  env: ApiEnvelope<T[]>,
  fallbackPage: number,
  fallbackLimit: number,
): PaginatedResult<T> {
  const items = Array.isArray(env.data) ? env.data : [];
  const meta: PaginationMeta = {
    page: typeof env.meta?.page === 'number' ? env.meta.page : fallbackPage,
    limit: typeof env.meta?.limit === 'number' ? env.meta.limit : fallbackLimit,
    total: typeof env.meta?.total === 'number' ? env.meta.total : items.length,
    pages:
      typeof env.meta?.pages === 'number'
        ? env.meta.pages
        : Math.max(1, Math.ceil(items.length / fallbackLimit)),
    durationMs: typeof env.meta?.durationMs === 'number' ? env.meta.durationMs : undefined,
  };
  return { items, meta, durationMs: meta.durationMs };
}

function qs(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      sp.set(k, String(v));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ message: string; access_token: string }> {
    const res = await request<{ message: string; access_token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return res.data;
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
    role: Exclude<UserRole, 'ADMIN'>;
  }): Promise<{ message: string; user: AuthUser }> {
    const res = await request<{ message: string; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async me(tokenOverride?: string | null): Promise<AuthUser> {
    const res = await request<AuthUser>('/auth/me', { method: 'GET' }, tokenOverride);
    return res.data;
  },

  // Deliveries (Member 4)
  async getOpenDeliveries(page = 1, limit = 20): Promise<PaginatedResult<Delivery>> {
    const res = await request<Delivery[]>(`/deliveries/open${qs({ page, limit })}`);
    return toPaginated(res, page, limit);
  },

  async getMyDeliveries(
    page = 1,
    limit = 20,
    status?: DeliveryStatus,
  ): Promise<PaginatedResult<Delivery>> {
    const res = await request<Delivery[]>(`/deliveries/my${qs({ page, limit, status })}`);
    return toPaginated(res, page, limit);
  },

  async getAllDeliveries(
    page = 1,
    limit = 20,
    status?: DeliveryStatus,
  ): Promise<PaginatedResult<Delivery>> {
    const res = await request<Delivery[]>(`/deliveries${qs({ page, limit, status })}`);
    return toPaginated(res, page, limit);
  },

  async getDelivery(id: number): Promise<Delivery> {
    const res = await request<Delivery>(`/deliveries/${id}`);
    return res.data;
  },

  async acceptDelivery(id: number): Promise<Delivery> {
    const res = await request<Delivery>(`/deliveries/${id}/accept`, { method: 'PATCH' });
    return res.data;
  },

  async updateDeliveryStatus(
    id: number,
    status: Extract<DeliveryStatus, 'PICKED_UP' | 'DELIVERED'>,
  ): Promise<Delivery> {
    const res = await request<Delivery>(`/deliveries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return res.data;
  },

  async createDelivery(claimId: number): Promise<Delivery> {
    const res = await request<Delivery>('/deliveries', {
      method: 'POST',
      body: JSON.stringify({ claimId }),
    });
    return res.data;
  },

  async deleteDelivery(id: number): Promise<{ message: string }> {
    const res = await request<{ message: string }>(`/deliveries/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  // Reviews (Member 4)
  async getReviews(
    page = 1,
    limit = 20,
    filters: { rating?: number; minRating?: number; maxRating?: number; donorId?: string; search?: string } = {},
  ): Promise<PaginatedResult<Review>> {
    const res = await request<Review[]>(`/reviews${qs({ page, limit, ...filters })}`);
    return toPaginated(res, page, limit);
  },

  async getReviewsSummary(donorId?: string): Promise<ReviewSummary> {
    const res = await request<ReviewSummary>(`/reviews/summary${qs({ donorId })}`);
    return res.data;
  },

  async getReview(id: number): Promise<Review> {
    const res = await request<Review>(`/reviews/${id}`);
    return res.data;
  },

  async createReview(input: { claimId: number; rating: number; comment?: string }): Promise<Review> {
    const res = await request<Review>('/reviews', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateReview(id: number, input: { rating?: number; comment?: string }): Promise<Review> {
    const res = await request<Review>(`/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async deleteReview(id: number): Promise<{ message: string }> {
    const res = await request<{ message: string }>(`/reviews/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  // Audit Logs (Member 4)
  async getAuditLogs(
    page = 1,
    limit = 20,
    filters: { action?: string; entity?: string; search?: string } = {},
  ): Promise<PaginatedResult<AuditLog>> {
    const res = await request<AuditLog[]>(`/audit-logs${qs({ page, limit, ...filters })}`);
    return toPaginated(res, page, limit);
  },

  // Helper endpoint (Member 3)
  async getClaims(page = 1, limit = 50): Promise<PaginatedResult<ClaimSummary>> {
    const res = await request<ClaimSummary[]>(`/claims${qs({ page, limit })}`);
    return toPaginated(res, page, limit);
  },
};
