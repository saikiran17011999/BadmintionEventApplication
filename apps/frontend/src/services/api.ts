/**
 * API Service
 *
 * Centralized API client for backend communication.
 */

const API_BASE = '/api';

class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('access_token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(response.status, data.error || 'An error occurred', data.code);
  }

  return data;
}

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    request<{ user: unknown; session: { accessToken: string; refreshToken: string } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    ),

  register: (email: string, password: string, fullName: string) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, fullName }),
    }),

  logout: () => request('/auth/logout', { method: 'POST' }),

  getMe: () => request<{ user: unknown; statistics: unknown }>('/auth/me'),

  refresh: (refreshToken: string) =>
    request<{ session: { accessToken: string; refreshToken: string } }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
};

// Events API
export const eventsApi = {
  list: (params?: { status?: string; upcoming?: boolean; myEvents?: boolean }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.upcoming) searchParams.set('upcoming', 'true');
    if (params?.myEvents) searchParams.set('myEvents', 'true');
    return request<{ events: unknown[] }>(`/events?${searchParams}`);
  },

  get: (id: string) =>
    request<{
      event: unknown;
      currentRound: unknown;
      userJoinStatus: unknown;
      isOrganiser: boolean;
    }>(`/events/${id}`),

  create: (data: {
    title: string;
    description?: string;
    location?: string;
    eventDate: string;
    startTime: string;
    endTime?: string;
    maxPlayers?: number;
    numCourts?: number;
    matchType?: 'singles' | 'doubles';
  }) =>
    request('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Parameters<typeof eventsApi.create>[0]>) =>
    request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request(`/events/${id}`, { method: 'DELETE' }),

  publish: (id: string) =>
    request(`/events/${id}/publish`, { method: 'POST' }),

  start: (id: string) =>
    request(`/events/${id}/start`, { method: 'POST' }),

  end: (id: string) =>
    request(`/events/${id}/end`, { method: 'POST' }),

  join: (id: string) =>
    request(`/events/${id}/join`, { method: 'POST' }),

  leave: (id: string) =>
    request(`/events/${id}/leave`, { method: 'DELETE' }),

  updateAttendance: (eventId: string, playerId: string, attendance: string) =>
    request(`/events/${eventId}/players/${playerId}/attendance`, {
      method: 'PUT',
      body: JSON.stringify({ attendance }),
    }),
};

// Rounds API
export const roundsApi = {
  list: (eventId: string) =>
    request<{ rounds: unknown[] }>(`/rounds/${eventId}`),

  generate: (eventId: string, algorithm?: string) =>
    request<{
      round: unknown;
      matches: unknown[];
      benchPlayers: unknown[];
      algorithmMetadata: unknown;
    }>('/rounds/generate', {
      method: 'POST',
      body: JSON.stringify({ eventId, algorithm }),
    }),

  complete: (roundId: string) =>
    request(`/rounds/${roundId}/complete`, { method: 'POST' }),
};

// Matches API
export const matchesApi = {
  get: (matchId: string) =>
    request<{ match: unknown }>(`/matches/${matchId}`),

  submitScore: (matchId: string, teamAScore: number, teamBScore: number) =>
    request<{ match: unknown; ratingUpdates: unknown[] }>(`/matches/${matchId}/score`, {
      method: 'POST',
      body: JSON.stringify({ teamAScore, teamBScore }),
    }),
};

// Players API
export const playersApi = {
  list: () => request<{ players: unknown[] }>('/players'),

  leaderboard: (limit?: number) =>
    request<{ leaderboard: unknown[] }>(`/players/leaderboard?limit=${limit || 50}`),

  get: (id: string) =>
    request<{ player: unknown; recentMatches: unknown[]; events: unknown[] }>(`/players/${id}`),

  updateProfile: (data: { fullName?: string; phone?: string; avatarUrl?: string }) =>
    request('/players/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  matchHistory: (playerId: string, limit?: number, offset?: number) =>
    request<{ matches: unknown[]; total: number }>(
      `/players/${playerId}/match-history?limit=${limit || 20}&offset=${offset || 0}`
    ),
};

// Admin API
export const adminApi = {
  dashboard: () =>
    request<{
      statistics: {
        totalUsers: number;
        roleCounts: { admin: number; organiser: number; player: number };
        totalEvents: number;
        activeEvents: number;
        totalMatches: number;
      };
      recentEvents: unknown[];
    }>('/admin/dashboard'),

  users: (params?: { role?: string; search?: string; limit?: number; offset?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.role) searchParams.set('role', params.role);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.offset) searchParams.set('offset', String(params.offset));
    return request<{ users: unknown[]; total: number }>(`/admin/users?${searchParams}`);
  },

  updateUserRole: (userId: string, role: string) =>
    request(`/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),

  deleteUser: (userId: string) =>
    request(`/admin/users/${userId}`, { method: 'DELETE' }),

  events: (params?: { status?: string; limit?: number; offset?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.offset) searchParams.set('offset', String(params.offset));
    return request<{ events: unknown[]; total: number }>(`/admin/events?${searchParams}`);
  },

  updateEventStatus: (eventId: string, status: string) =>
    request(`/admin/events/${eventId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  deleteEvent: (eventId: string) =>
    request(`/admin/events/${eventId}`, { method: 'DELETE' }),
};

export { ApiError };
